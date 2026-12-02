module.exports = {
    name: "Set Voice Channel Status",

    description: "Sets the status of a voice channel (the text under the channel name, \"Set channel status\" in Discord). Empty text removes the status. The bot needs the permission \"Set Voice Channel Status\" (in the channel) or \"Manage Channels\".",

    category: "Channel Stuff",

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
            "description": "Acceptable Types: Object, Text, Unspecified\n\nDescription: The voice channel (object or ID) to update.",
            "types": ["object", "text", "unspecified"],
            "required": true
        },
        {
            "id": "status_text",
            "name": "Status Text",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The status text (max. 500 characters, emojis like :fire: or <:name:id> work). Empty = option \"Status Text\".",
            "types": ["text", "unspecified"]
        },
        {
            "id": "reason",
            "name": "Reason",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The reason for the audit log. OPTIONAL.",
            "types": ["text", "unspecified"]
        }
    ],

    options: [
        {
            "id": "status_text",
            "name": "Status Text",
            "description": "Description: The status text if the input is empty. Both empty removes the status.",
            "type": "TEXT"
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when the status was set.",
            "types": ["action"]
        },
        {
            "id": "action_error",
            "name": "Action (Error)",
            "description": "Type: Action\n\nDescription: Executes the following blocks if the status could not be set (no voice channel, missing permission, …).",
            "types": ["action"]
        },
        {
            "id": "error_message",
            "name": "Error Message",
            "description": "Type: Text\n\nDescription: Why the status could not be set.",
            "types": ["text"]
        }
    ],

    async code(cache) {
        const input = this.GetInputValue("channel", cache);
        const text = this.GetInputValue("status_text", cache);
        const reason = this.GetInputValue("reason", cache);
        const status = String(text !== undefined && text !== null && text !== "" ? text : this.GetOptionValue("status_text", cache) ?? "").slice(0, 500);

        const fail = (message) => {
            this.StoreOutputValue(message, "error_message", cache);
            this.RunNextBlock("action_error", cache);
        };

        try {
            const client = input?.client ?? this.client;
            const channel = typeof input === "object" && input !== null && input.id
                ? input
                : await client.channels.fetch(String(input ?? "").trim()).catch(() => null);
            if (!channel) return fail("Voice channel not found.");
            // 2 = GuildVoice; stage channels have no status
            if (channel.type !== 2) return fail(`"${channel.name ?? channel.id}" is not a voice channel.`);

            // discord.js has no method for it: PUT /channels/{id}/voice-status
            await client.rest.put(`/channels/${channel.id}/voice-status`, {
                body: { status: status || null },
                ...(reason ? { reason: String(reason) } : {})
            });
            this.RunNextBlock("action", cache);
        } catch (error) {
            fail(error?.message ?? String(error));
        }
    }
};
