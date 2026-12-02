module.exports = {
    name: "Bard AI Chat",

    description: "Use the Google Bard AI API to ask questions and return useful answers in a Chat Version",

    category: "BardAI",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The text to put in the message.",
            "types": ["text", "unspecified"]
        },
        {
            "id": "srv_usr_mem",
            "name": "Server/User/Member",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The Server/User/Member who owns the Chat...",
            "types": ["object", "unspecified"],
            "required": true
        }
    ],

    options: [
        {
            "id": "__Secure-1PSID",
            "name": "Gemini API Key",
            "description": "Acceptable Types: Text\n\nDescription: API key of Google Gemini (https://aistudio.google.com/apikey). Google replaced Bard with Gemini, the former cookies no longer work.",
            "type": "TEXT"
        },
        {
            "id": "initprompt",
            "name": "Initial Prompt",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The first Thing to tell Bard AI, for example some markdown settings or Language or Other Stuff. (Optional)\n\nNot sure if it actually works or if it changes anything...",
            "type": "TEXT"
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The text to put in the message.",
            "type": "TEXT"
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "response",
            "name": "Response",
            "description": "Type: Object\n\nDescription: The message obtained.",
            "types": ["text"]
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

        const key = this.GetOptionValue("__Secure-1PSID", cache);
        const text = this.GetInputValue("text", cache) || this.GetOptionValue("text", cache);
        if (!key || !text) throw new Error("Missing Field: Gemini API Key or Text (Bard AI Block)");
        // Bard was replaced by Gemini; its browser cookies cannot be used any more
        if (/^g\.a0/.test(key)) throw new Error("Bard wurde von Google eingestellt: bitte im Block einen Gemini API Key eintragen (https://aistudio.google.com/apikey).");
        const owner = this.GetInputValue("srv_usr_mem", cache);
        const instructions = this.GetOptionValue("initprompt", cache);
        const data = this.getDBB().Data.data.custom;
        let messages = [];
        try {
            messages = JSON.parse(data[owner.id]);
            if (!Array.isArray(messages)) messages = [];
        } catch {
            // first message or a chat of the former service
        }
        messages.push({ role: "user", parts: [{ text: String(text) }] });
        const response = await askGemini({ key, model: "gemini-2.5-flash", contents: messages, instructions });
        messages.push({ role: "model", parts: [{ text: response }] });
        data[owner.id] = JSON.stringify(messages);
        this.saveData();

        this.StoreOutputValue(response, "response", cache);
        this.RunNextBlock("action", cache);
    }
}