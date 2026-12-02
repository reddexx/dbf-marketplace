module.exports = {
    name: "Check if Message Exists",
    
    description: "Checks if a message still exists or has been deleted.",
    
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
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The message to check.",
            "types": ["object", "unspecified"],
            "required": true
        }
    ],
    
    options: [],
    
    outputs: [
        {
            "id": "action_true",
            "name": "Action (Exists)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the message exists.",
            "types": ["action"]
        },
        {
            "id": "action_false",
            "name": "Action (Deleted)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the message is deleted.",
            "types": ["action"]
        },
        {
            "id": "boolean_result",
            "name": "Exists",
            "description": "Type: Boolean\n\nDescription: Returns true if the message exists, false otherwise.",
            "types": ["boolean"]
        }
    ],
    
    async code(cache) {
        const message = this.GetInputValue("message", cache);
        
        try {
            // Attempt to fetch the message
            await message.channel.messages.fetch(message.id);
            
            // If the message is successfully fetched, it exists
            this.StoreOutputValue(true, "boolean_result", cache);
            this.RunNextBlock("action_true", cache);
        } catch (error) {
            // If an error occurs (e.g., message not found), it's considered deleted
            this.StoreOutputValue(false, "boolean_result", cache);
            this.RunNextBlock("action_false", cache);
        }
    }
};