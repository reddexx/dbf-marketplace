module.exports = {
    name: "Get Property From Object x1",

    description: "Gets the property from the object.",

    category: "Object Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "object",
            "name": "Object",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The object to get the property.",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "key1",
            "name": "Key 1",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The key of the property to get.",
            "types": ["text", "unspecified"],
        }
    ],

    options: [
        {
            "id": "option",
            "name": "Object Option",
            "description": "Description: Select the Option",
            "type": "SELECT",
            "options": {
                1: "Object",
                2: "Raw Value"
            }
        },
        {
            "id": "key1",
            "name": "Key 1 ",
            "description": "Acceptable Types: Number, Unspecified\n\nDescription: The number of the specific workspace. Starts at \"1\". Only use this input if you selected the option \"Specific Workspace\" in \"Variable Restriction Type\". (OPTIONAL)",
            "type": "TEXT"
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
            "id": "value1",
            "name": "Value 1",
            "description": "Type: Object\n\nDescription: The property value obtained.",
            "types": ["object", "unspecified", "text"]
        }

    ],

    code(cache) {
        let raw, raw2, result;
        const object = this.GetInputValue("object", cache);
        let key1 = this.GetInputValue("key1", cache);
        let option = this.GetOptionValue("option", cache);

    if (key1 == undefined)
    {
        key1 = this.GetOptionValue("key1", cache)
    }

if (option == 1) {

    if ((object[key1]) != undefined)
    {
        this.StoreOutputValue(object[key1], "value1", cache);
    }

} else if (option == 2)
        {
            let ObjectConvertToString;

            if ((object[key1]) != undefined)
            {
                ObjectConvertToString = (object[key1]);
                raw = JSON.stringify(ObjectConvertToString);
                raw2 = raw.replace('"', '');
                result = raw2.replace('"', '');
                this.StoreOutputValue(result, "value1", cache);
            }
        }

        this.RunNextBlock("action", cache);
    }
}