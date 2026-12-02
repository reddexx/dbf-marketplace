module.exports = {
    name: "Create Queue in Voice Channel",

    description: "This Block creates a queue and Joins a Voice Channel by @XCraftTM",

    category: ".Audio V2",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "voicechannel",
            "name": "Voice Channel",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The Voice Channel to join...",
            "types": ["object", "unspecified"],
            "required": true
        },
    ],

    options: [
        {
            "id": "leaveonempty",
            "name": "Leave on Empty Queue?",
            "description": "Description: Leave on Empty Queue?",
            "type": "SELECT",
            "options": {
                false: "False/No",
				true: "True/Yes"
            }
        },
        {
            "id": "autoselfdeaf",
            "name": "Deaf Bot?",
            "description": "Description: Deaf Bot? (More Privacy)",
            "type": "SELECT",
            "options": {
                true: "True/Yes",
                false: "False/No"
            }
        },
        {
            "id": "leaveonened",
            "name": "Leave on End?",
            "description": "Description: Leave on End?",
            "type": "SELECT",
            "options": {
                false: "False/No",
				true: "True/Yes"
            }
        },
        {
            "id": "initialvolume",
            "name": "Initial Volume",
            "description": "Description: The Volume the bot should have!",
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
            "id": "queue",
            "name": "Queue",
            "description": "Type: Object, Unspecified\n\nDescription: The Queue Object!",
            "types": ["object", "unspecified"]
        }
    ],

    async code(cache) {
        const { useMainPlayer } = require("discord-player");
        const voicechannel = this.GetInputValue("voicechannel", cache);
        const isOn = (name) => [true, "true"].includes(this.GetOptionValue(name, cache));

        const queue = useMainPlayer().nodes.create(voicechannel.guild, {
            leaveOnEmpty: isOn("leaveonempty"),
            selfDeaf: isOn("autoselfdeaf"),
            leaveOnEnd: isOn("leaveonened"),
            volume: parseInt(this.GetOptionValue("initialvolume", cache)) || 50,
            metadata: { channel: voicechannel }
        });

        try {
            if (!queue.connection) await queue.connect(voicechannel);
        } catch (e) {
            queue.delete();
            throw new Error("Could not join the set Voice Channel: " + e.message);
        }

        this.StoreOutputValue(queue, "queue", cache);
        this.RunNextBlock("action", cache);
    }
}