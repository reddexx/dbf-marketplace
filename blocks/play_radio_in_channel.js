module.exports = {
    name: "Play Radio in Channel",

    description: "Plays a Radio station in a channel.",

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
            "description": "Acceptable Types: Object, Unspecified\n\nDescription: The Voice Channel to connect to and play the Radio Station in.",
            "types": ["object", "unspecified"],
            "required": true
        },
        {
            "id": "query",
            "name": "Radio Station",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The Radio Station to search for and play.",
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
        await this.require('radio-browser')
        const player = await this.getDependency("DiscordPlayer", cache).player;
        const query = this.GetInputValue("query", cache);
        const channel = this.GetInputValue("channel", cache);
        const { createAudioResource } = require('@discordjs/voice');

        const delay = ms => new Promise(res => setTimeout(res, ms));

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

        const search = `http://de1.api.radio-browser.info/json/stations/search?name=${encodeURIComponent(query)}&hidebroken=true&order=votes&reverse=true`

        const queues = await player.nodes.create(channel, {
            leaveOnEmpty: leaveonempty, selfDeaf: autoselfdeaf, leaveOnEnd: leaveonened, volume: initialvolume,
            metadata: {
                channel: channel
            },
        });

        try {
            if (!queues.connection) await queues.connect(channel);
        } catch (e) {
            queues.delete();
            throw new Error("Could not join the set Voice Channel: " + e.message);
        }


        async function fetchAsync(search) {
            let response = await fetch(search);
            let data = await response.json();
            let radio1 = data[0];
            if (!radio1) throw new Error("Radio station not found: " + query);
            let radioUrl = radio1.url_resolved || radio1.url;
            
            const resource = createAudioResource(radioUrl, {
                inlineVolume: true
            })
            resource.volume.setVolume(initialvolume / 100)
            queues.node.playRaw(resource).catch((error) => console.error(error))
            return;
        }

        
        await fetchAsync(search);

        await delay(100);
        this.RunNextBlock("action", cache);
    }
};
