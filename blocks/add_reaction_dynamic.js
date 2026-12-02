module.exports = {
    name: "Add Reaction (Dynamic)",

    description: "Adds multiple reactions to a message dynamically.",

    category: "Message Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "message",
            "name": "Message",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The message to add the reactions to.",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "emojis",
            "name": "Emojis",
            "description": "Acceptable Types: Text, Object, Unspecified\n\nDescription: A list of emojis (😀, 😂, etc...) or server emojis to add to the message. Each emoji should be separated by a comma.",
            "types": ["text", "object", "unspecified"],
            "multiInput": true,
            "required": true
        }
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when all reactions are added successfully.",
            "types": ["action"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Type: Text\n\nDescription: Executes if there is an error adding a reaction.",
            "types": ["text"]
        }
    ],

    async code(cache) {
        const message = this.GetInputValue("message", cache);
        const emojis = this.GetInputValue("emojis", cache);

        if (!emojis || !Array.isArray(emojis) || emojis.length === 0) {
            console.error("No emojis provided.");
            this.StoreOutputValue("No emojis provided.", "error", cache);
            return this.RunNextBlock("action", cache);
        }

        try {
            for (const emoji of emojis) {
                await message.react(emoji);
            }
            this.RunNextBlock("action", cache);
        } catch (error) {
            console.error(`Failed to react to message: ${error}`);
            this.StoreOutputValue(error.message, "error", cache);
        }
    }
}