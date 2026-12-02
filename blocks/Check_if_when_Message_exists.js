module.exports = {
    name: "Check if when Message exists",

    description: "Check Message",

    category: "Message Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "object",
            "name": "Message",
            "description": "Acceptable Types: Number, Unspecified\n\nDescription: How long to wait to delete the message in milliseconds. Default: \"0\". (OPTIONAL)",
            "types": ["object", "unspecified"]
        }
    ],

    options: [],

    outputs: [
        {
            "id": "action_true",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "action_false",
            "name": "Action (Error)",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "boolean_result",
            "name": "boolean",
            "description": "Type: Unspecified\n\nDescription: The information obtained from the object.",
            "types": ["boolean"]
        }
    ],

    async code(cache) {
        const message = this.GetInputValue("object", cache);

        let exists = false;
        try {
            exists = Boolean(message && await message.channel.messages.fetch({ message: message.id, force: true }));
        } catch (error) {
            exists = false;
        }

        this.StoreOutputValue(exists, "boolean_result", cache);
        this.RunNextBlock(exists ? "action_true" : "action_false", cache);
    }
}