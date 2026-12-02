module.exports = {
    name: "Get Helldivers2 info",

    description: "get Information to Warframe",


    category: "API",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "result",
            "name": "object",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["object", "undefined"]
        },
    ],

    async code(cache) {
        const response = await fetch("https://api.helldivers2.dev/api/v1/war", {
            headers: { "X-Super-Client": "discord-bot", "X-Super-Contact": "discord-bot" }
        });
        if (!response.ok) throw new Error(`Helldivers 2: HTTP ${response.status}`);

        this.StoreOutputValue(await response.json(), "result", cache);
        this.RunNextBlock("action", cache);
    }
}