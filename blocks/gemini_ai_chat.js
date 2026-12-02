module.exports = {
    name: "Gemini AI Chat",

    description: "Use the Google Gemini AI API to ask questions and return useful answers in a Chat Version (Remembers last Messages)",

    category: "GeminiAI",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Executes this block.",
            "types": ["action"]
        },
        {
            "id": "text",
            "name": "Text",
            "description": "The text to put in the message.",
            "types": ["text", "unspecified"]
        },
        {
            "id": "image",
            "name": "Image",
            "description": "The Image you want the AI to see. Supports URL and Path.",
            "types": ["text", "unspecified"]
        },
        {
            "id": "instructions",
            "name": "System Instructions",
            "description": "Instruct what the model should act like (i.e. a persona, output format, style/tone, goals/rules, and additional context)",
            "types": ["text", "unspecified"]
        },
        {
            "id": "srv_usr_mem",
            "name": "Server/User/Member",
            "description": "The Server/User/Member who owns the Chat...",
            "types": ["object", "unspecified"],
            "required": true
        }
    ],

    options: [
        {
            "id": "key",
            "name": "API Key",
            "description": "The Cookie Secret of the Gemini AI. \nYou can find more Info on how to get the Cookie Secret at: \nhttps://aistudio.google.com/app/apikey",
            "type": "TEXT"
        },
        {
            id: "model",
            name: "Model",
            description:
                "The Model to use for the AI. \nYou can find more Info on how to get the Model at: \nhttps://ai.google.dev/gemini-api/docs/models",
            type: "SELECT",
            options: {
                "gemini-2.5-pro": "Gemini 2.5 Pro",
                "gemini-2.5-flash": "Gemini 2.5 Flash",
                "gemini-2.5-flash-lite": "Gemini 2.5 Flash-Lite",
                "gemini-2.0-flash": "Gemini 2.0 Flash",
                "gemini-2.0-flash-lite": "Gemini 2.0 Flash-Lite"
            },
        },
        {
            "id": "instructions",
            "name": "System Instructions",
            "description": "Instruct what the model should act like (i.e. a persona, output format, style/tone, goals/rules, and additional context)",
            "type": "text",
            "defaultValue": "You must stay under 2000 Characters in the response, but can get near the 2000 characters if required! You are in a Discord Chat, replying to a Member and are able to use Discord Formatting to reply to messages!"
        },
        {
            "id": "text",
            "name": "Text",
            "description": "The text to put in the message.",
            "type": "TEXT"
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "Action (Complete)",
            "description": "Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "response",
            "name": "Response (Complete)",
            "description": "The message obtained.",
            "types": ["text", "unspecified"]
        },
        {
            "id": "action_stream",
            "name": "Action (Stream)",
            "description": "This Action will run every Time the AI sends a new part of the Message.",
            "types": ["action"]
        },
        {
            "id": "response_stream",
            "name": "Response (Stream)",
            "description": "This Streams a part of the generated Text. You can use this to edit a existing Message with the AI.",
            "types": ["text", "unspecified"]
        }
    ],

    async code(cache) {
        async function askGemini({ key, model, contents, instructions }) {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
                method: "POST",
                headers: { "Content-Type": "application/json", "x-goog-api-key": String(key ?? "").trim() },
                body: JSON.stringify({ contents, ...(instructions ? { systemInstruction: { parts: [{ text: instructions }] } } : {}) })
            });
            const data = await response.json();
            if (!response.ok) throw new Error(`Gemini: ${data.error?.message ?? response.status}`);
            return (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("");
        }
        async function imagePart(image) {
            if (!image) return [];
            let buffer = image, mimeType = "image/png";
            if (typeof image === "string" && image.startsWith("http")) {
                const response = await fetch(image);
                if (!response.ok) throw new Error(`Image: HTTP ${response.status}`);
                mimeType = (response.headers.get("content-type") || mimeType).split(";")[0];
                buffer = Buffer.from(await response.arrayBuffer());
            } else if (typeof image === "string") buffer = require("fs").readFileSync(image);
            return [{ inlineData: { mimeType, data: Buffer.from(buffer).toString("base64") } }];
        }

        const key = this.GetOptionValue("key", cache);
        const text = this.GetInputValue("text", cache) ?? this.GetOptionValue("text", cache);
        const instructions = this.GetInputValue("instructions", cache) || this.GetOptionValue("instructions", cache) || "You must stay under 2000 Characters in the response, but can get near the 2000 characters if required! You are in a Discord Chat, replying to a Member and are able to use Discord Formatting to reply to messages!";
        const image = this.GetInputValue("image", cache);
        const model = this.GetOptionValue("model", cache) || "gemini-2.5-flash";
        const owner = this.GetInputValue("srv_usr_mem", cache);

        let response;
        try {
            const data = this.getDBB().Data.data.custom;
            let messages = [];
            try {
                messages = JSON.parse(data[owner.id]);
                if (!Array.isArray(messages)) messages = [];
            } catch {
                // first message or a chat of the former service
            }
            messages.push({ role: "user", parts: [{ text: String(text) }, ...(await imagePart(image))] });
            response = await askGemini({ key, model, contents: messages, instructions });
            messages.push({ role: "model", parts: [{ text: response }] });
            data[owner.id] = JSON.stringify(messages);
            this.saveData();
        } catch (error) {
            console.error(error);
            this.StoreOutputValue("An Error Occured, please Verify your API Key! (Check Console for More Info)", "response", cache);
            this.RunNextBlock("action", cache);
            return;
        }
        this.StoreOutputValue(response, "response_stream", cache);
        this.RunNextBlock("action_stream", cache);
        this.StoreOutputValue(response, "response", cache);
        this.RunNextBlock("action", cache);
    }
}