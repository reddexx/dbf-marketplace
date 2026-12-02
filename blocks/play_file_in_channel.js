module.exports = {
    name: "Play File in Channel",

    description: "Plays audio (e.g. .mp3) in a channel.",

    category: ".Audio V2",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "channel",
            "name": "Voice Channel",
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The Voice Channel to connect to and play the File in.",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "path",
            "name": "Song File Path",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Song File you want to Play.",
            "types": ["text", "unspecified"],
            "required": true
        }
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
        }
    ],

    async code(cache) {
        const filePath = this.GetInputValue("path", cache);
        const player = await this.getDependency("DiscordPlayer", cache).player;
        const { createAudioResource } = require('@discordjs/voice');
        const { QueryType } = await this.require("discord-player");

        const delay = ms => new Promise(res => setTimeout(res, ms));

        const channel = this.GetInputValue("channel", cache);
        var leaveonempty = this.GetOptionValue("leaveonempty", cache);
        var autoselfdeaf = this.GetOptionValue("autoselfdeaf", cache);
        var leaveonened = this.GetOptionValue("leaveonened", cache);
        var initialvolume = parseInt(this.GetOptionValue("initialvolume", cache)) || 50;
        const old = player.nodes.get(channel.guildId)
        
        if(old) {
            old.delete();
            await delay(200);
        }

        if (leaveonempty == "true") {
            leaveonempty = true;
        } else {
            leaveonempty = false;
        }

        if (autoselfdeaf == "true") {
            autoselfdeaf = true;
        } else {
            autoselfdeaf = false;
        }

        if (leaveonened == "true") {
            leaveonened = true;
        } else {
            leaveonened = false;
        }

        const queue = await player.nodes.create(channel, {
            leaveOnEmpty: leaveonempty, autoSelfDeaf: autoselfdeaf, leaveOnEnd: leaveonened, volume: initialvolume,
            metadata: {
                channel: channel
            },
        });

        try {
            if (!queue.connection) await queue.connect(channel);
        } catch (e) {
            queue.delete();
            console.log("Could not join the set Voice Channel...\nError: " + e);
        }


        const resource = createAudioResource(filePath, {
            searchEngine: QueryType.FILE,
            inlineVolume: true,
        });
        resource.volume.setVolume(initialvolume / 100)

        await queue.node.playRaw(resource);

        await delay(100);
        this.RunNextBlock("action", cache);
    }
}