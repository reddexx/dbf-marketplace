module.exports = {   
   name: "Chat GPT Turbo Reply V2",

    description: "None",

    category: "Message Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "id",
            "name": "Organisation ID",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The text to put in the message. (OPTIONAL)",
            "types": ["text", "unspecified"]
        },
        {
            "id": "key",
            "name": "API Key",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The text to put in the message. (OPTIONAL)",
            "types": ["text", "unspecified"]
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The text to put in the message. (OPTIONAL)",
            "types": ["text", "unspecified"]
        },
		{
			"id": "prompt",
			"name": "Prompt",
			"description": "Acceptable Types: Text, Unspecified\n\nDescription: The prompt to give ChatGPT.  Use these as parameters for your bot's personality.  DO NOT USE QUOTE MARKS. (OPTIONAL)",
			"types": ["text", "unspecified"]
		},
        {
			"id": "usermsg",
			"name": "User Response",
			"description": "Acceptable Types: Text, Unspecified\n\nDescription: Could be a collection of stuff to use as data for the chatbot. (OPTIONAL)",
			"types": ["text", "unspecified"]
		}
		
    ],

    options: [],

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
        const id = this.GetInputValue("id", cache);
        const key = this.GetInputValue("key", cache);
        const text = this.GetInputValue("text", cache);
        const prompt = this.GetInputValue("prompt", cache);
        const usermsg = this.GetInputValue("usermsg", cache);

        const result = await fetch("https://api.openai.com/v1/chat/completions", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${key}`,
                ...(id ? { "OpenAI-Organization": id } : {})
            },
            body: JSON.stringify({ model: "gpt-4o-mini", messages: [{ role: "system", content: String(prompt ?? "") }, { role: "user", content: (usermsg ? "Chat History: " + usermsg + "\n" : "") + "member: " + text }] })
        });
        const data = await result.json();
        if (!result.ok) throw new Error(`OpenAI: ${data.error?.message ?? result.status}`);

        this.StoreOutputValue(data.choices[0].message.content, "response", cache);
        this.RunNextBlock("action", cache);
    }
}