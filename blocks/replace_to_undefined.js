module.exports = {
    name: "Replace with Undefined",
    
    description: "Replaces a specific value in the input with undefined.",
    
    category: "Utilities",
    
    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "The action input that triggers this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "input",
            "name": "Input Value",
            "description": "The input value to check and potentially replace.",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "number", "text", "list"],
            "required": true
        },
        {
            "id": "value_to_replace",
            "name": "Value to Replace",
            "description": "The specific value that should be replaced with undefined.",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "number", "text", "list"],
            "required": true
        }
    ],
    
    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "The action output that will be executed after this block finishes.",
            "types": ["action"]
        },
        {
            "id": "output",
            "name": "Output Value",
            "description": "The output value, which will be undefined if the input matches the value to replace.",
            "types": ["unspecified", "undefined"]
        }
    ],
    
    async code(cache) {
        const inputValue = this.GetInputValue("input", cache);
        const valueToReplace = this.GetInputValue("value_to_replace", cache);
        
        let outputValue = inputValue;
        
        if (inputValue === valueToReplace || ((typeof inputValue === "string" || Array.isArray(inputValue)) && inputValue.includes(valueToReplace))) {
            outputValue = undefined;
        }
        
        this.StoreOutputValue(outputValue, "output", cache);
        this.RunNextBlock("action", cache);
    }
};