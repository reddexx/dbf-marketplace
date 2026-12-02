module.exports = {
    name: "check if when List exists",
    
    description: "Checks if a value is a list.",
    
    category: "Extras",
    
    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "value",
            "name": "Value",
            "description": "Acceptable Types: Unspecified\n\nDescription: The value to check if it is a list.",
            "types": ["unspecified"],
            "required": true
        }
    ],
    
    outputs: [
        {
            "id": "action_true",
            "name": "Action (True)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the value is a list.",
            "types": ["action"]
        },
        {
            "id": "action_false",
            "name": "Action (False)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the value is not a list.",
            "types": ["action"]
        },
        {
            "id": "is_list",
            "name": "Is List",
            "description": "Type: Boolean\n\nDescription: Returns true if the value is a list, false otherwise.",
            "types": ["boolean"]
        }
    ],
    
    async code(cache) {
        const value = this.GetInputValue("value", cache);
        const isList = Array.isArray(value);
        
        this.StoreOutputValue(isList, "is_list", cache);
        
        if (isList) {
            this.RunNextBlock("action_true", cache);
        } else {
            this.RunNextBlock("action_false", cache);
        }
    }
};