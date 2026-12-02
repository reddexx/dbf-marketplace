module.exports = {
    name: "Bard AI - Google Lens",

    description: "Use the Google Bard AI API to send the AI a Picture URL and it will send your a result what the image shows",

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
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Prompt for the Image to ask...",
            "types": ["text", "unspecified"]
        },
        {
            "id": "image",
            "name": "Image",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Image you want the AI to see. Supports URL and Path.",
            "types": ["text", "unspecified"]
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
            "id": "text",
            "name": "Text",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Prompt for the Image to ask...",
            "type": "text"
        },
        {
            "id": "url",
            "name": "Image URL",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Image you want the AI to see",
            "types": ["text", "unspecified"]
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
        const image = this.GetInputValue("image", cache) || this.GetOptionValue("url", cache);
        const messages = [];
        messages.push({ role: "user", parts: [{ text: String(text) }, ...(await imagePart(image))] });
        const response = await askGemini({ key, model: "gemini-2.5-flash", contents: messages });

        this.StoreOutputValue(response, "response", cache);
        this.RunNextBlock("action", cache);
    }
}