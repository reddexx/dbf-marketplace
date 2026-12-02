module.exports = {
    name: "Convert List to Text non Seperator",

    description: "Converts the list to text.",

    category: "List Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "list",
            "name": "List",
            "description": "Acceptable Types: List, Unspecified\n\nDescription: The list to convert to text.",
            "types": ["list", "unspecified"],
            "required": true
        }
    ],

    options: [],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Type: Text\n\nDescription: The text generated from the conversion of the list.",
            "types": ["text"]
        }
    ],

    code(cache) {
        let result = "";
        const list = this.GetInputValue("list", cache);

        for (const element of list) {
            result += element;
        }


        this.StoreOutputValue(result, "text", cache);
        this.RunNextBlock("action", cache);
    }
}