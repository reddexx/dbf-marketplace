module.exports = {
    name: "Check Multiple Values Existence and Return First Found",

    description: "Checks if any of the provided input values exist and returns the first existing value as output.",

    category: "Utilities",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"],
            "required": true
        },
        {
            "id": "textInputs",
            "name": "Values to Check",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: Multiple text inputs to check for existence.",
            "types": ["text", "unspecified"],
            "multiInput": true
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
            "id": "firstExistingValue",
            "name": "First Existing Value",
            "description": "Type: Text\n\nDescription: The first text input that exists, or an empty string if none exist.",
            "types": ["text"]
        }
    ],

    async code(cache) {
        const textInputs = this.GetInputValue("textInputs", cache) || [];
        let firstExistingValue = "";

        if (textInputs && textInputs.length > 0) {
            for (const textInput of textInputs) {
                if (textInput && textInput !== null && textInput !== undefined && textInput !== "") {
                    firstExistingValue = textInput;
                    break;
                }
            }
        }

        this.StoreOutputValue(firstExistingValue, "firstExistingValue", cache);
        this.RunNextBlock("action", cache);
    }
};