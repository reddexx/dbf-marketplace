module.exports = {
    name: "Delete Message (MOD)",

    description: "Deletes the message.",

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
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        }
    ],

    async code(cache) {
        const oMessage = this.GetInputValue("object", cache);
        oMessage.delete().catch(() => null);
        this.RunNextBlock("action", cache);
    }
}