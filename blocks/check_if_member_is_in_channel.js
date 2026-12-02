module.exports = {
    name: "Check If Member is in a Voice Channel.",

    description: "Checks if user is in a vc",

    category: "Channel Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "member",
            "name": "Member",
            "description": "Acceptable Types: Object, Text, Unspecified\n\nDescription: The member to check if is in the voice channel. Supports Member/User ID. Leave blank to check your bot instead. (OPTIONAL)",
            "types": ["object", "text", "unspecified"]
        }
    ],

    options: [],

    outputs: [
        {
            "id": "action1",
            "name": "Action (If True)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the voice channel has the member.",
            "types": ["action"]
        },
        {
            "id": "action2",
            "name": "Action (If False)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the voice channel does not have the member.",
            "types": ["action"]
        },
        {
            "id": "voice_channel",
            "name": "Voice Channel if true",
            "description": "The voice channel if true",
            "types": ["object"]
        },
    ],

    code(cache) {
        const member = this.GetInputValue("member", cache);
    
        if (member.voice.channel === null) {
            this.RunNextBlock("action2", cache);
            }
            else
            {
            const vc = member.voice.channel;

            this.StoreOutputValue(vc, "voice_channel", cache);
            this.RunNextBlock("action1", cache);
        }
        
        

        
    },
}