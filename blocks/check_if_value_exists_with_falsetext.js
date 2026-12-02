module.exports = {
    name: "Check If Value Exists (with false text)",

    description: "Checks if the value exists.",

    category: "Extras",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "value",
            "name": "Value",
            "description": "Acceptable Types: Unspecified, Undefined, Null, Object, Boolean, Date, Number, Text, List\n\nDescription: The value to check if exists.",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "date", "number", "text", "list"],
            "required": true
        },
        {
            "id": "ifFalsevalue",
            "name": "if False Value",
            "description": "Description: The value of if False Value",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "date", "number", "text", "list"]
        },
        {
            "id": "ifTruevalue",
            "name": "if True Value",
            "description": "Description: The value of if False Value",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "date", "number", "text", "list"]
        }
    ],

    options: [
        {
            id: "ifFalsevalue",
            name: "if False Value",
            description: "Description: The value of if False Value",
            type: "TEXT"
        },
        {
            id: "ifTruevalue",
            name: "if True Value",
            description: "Description: The value of if False Value",
            type: "TEXT"
        }
    ],

    outputs: [
        {
            "id": "action1",
            "name": "Action (If True)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the value exists.",
            "types": ["action"]
        },
        {
            "id": "action2",
            "name": "Action (If False)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the value does not exists.",
            "types": ["action"]
        },
        {
            "id": "result",
            "name": "Value",
            "description": "Acceptable Types: Unspecified, Undefined, Null, Object, Boolean, Date, Number, Text, List\n\nDescription: The value to check if exists.",
            "types": ["unspecified", "undefined", "null", "object", "boolean", "date", "number", "text", "list"]
        }
    ],



    code: function(cache) {
        let result;
        const value = this.GetInputValue("value", cache);
        const ifFalsevalue = this.GetInputValue("ifFalsevalue", cache);
        const ifTruevalue = this.GetInputValue("ifTruevalue", cache);

        if (value == undefined) {
            {
                result = ifFalsevalue;
            }
            if (ifFalsevalue == undefined) {
                result = this.GetOptionValue("ifFalsevalue", cache);
            }
        }
        if (value != undefined) {
            {
                result = ifTruevalue;
            }
            if (ifTruevalue == undefined) {
                result = this.GetOptionValue("ifTruevalue", cache);
            }
        }

        this.StoreOutputValue(result, "result", cache);
        this.RunNextBlock(value != undefined ? "action1" : "action2", cache);
    }
}