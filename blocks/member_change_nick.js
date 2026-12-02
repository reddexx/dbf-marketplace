module.exports = {
    name: "Member Change Nickname",

    description: "Member Nickname Change",

    category: ".Hyper",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "types": ["action"],
            "required": true        
        },
        {
            "id": "member",
            "name": "Member",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "nick",
            "name": "Nick",
            "types": ["text", "unspecified"],
            "required": true
        }
    ],

    options: [

    ],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        }
    ],

    code(cache) {
        const member = this.GetInputValue("member", cache);
        const nick = this.GetInputValue("nick", cache);

        member.setNickname(nick);

        this.RunNextBlock('action', cache);
    }
};