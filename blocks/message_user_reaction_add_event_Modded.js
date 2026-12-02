module.exports = {
    name: "Message User Reaction Add [Event]",
    
    description: "When a user reaction is added to a message, this event will trigger, with options to filter by user type, specific user ID, channel, and reaction emoji.",
    
    category: "Events",
    
    auto_execute: true,
    
    inputs: [
        {
            "id": "member_id",
            "name": "MemberID/UserID",
            "description": "The ID of the specific member or user to filter for (optional).",
            "types": ["text", "number", "unspecified"]
        },
        {
            "id": "channel_id_name",
            "name": "Channel ID/Name",
            "description": "The ID or name of the channel to filter for (optional).",
            "types": ["text", "number", "unspecified"]
        },
        {
            "id": "emoji_filter",
            "name": "Emoji (Name/ID)",
            "description": "The Emoji Name or ID to filter for (optional). For custom emojis, use the format <:name:id>.",
            "types": ["text", "unspecified"]
        }
    ],
    
    options: [
        {
            "id": "user_type",
            "name": "User Type",
            "description": "Filter the event based on the type of user that added the reaction.",
            "type": "SELECT",
            "options": {
                "all": "All Users",
                "bot": "Only Bots",
                "member": "Only Members"
            }
        },
        {
            "id": "specific_user",
            "name": "Specific User Only",
            "description": "Only trigger the event for a specific user.",
            "type": "CHECKBOX"
        },
        {
            "id": "channel_type",
            "name": "Channel Filter Type",
            "description": "Filter by channel ID or channel name.",
            "type": "SELECT",
            "options": {
                "all": "All Channels",
                "id": "Only ID",
                "name": "Only Name"
            }
        },
        {
            "id": "emoji_text",
            "name": "Emoji (Name/ID)",
            "description": "The Emoji Name or ID to filter for (optional). For custom emojis, use the format <:name:id>.",
            "type": "TEXT"
        },
        {
            "id": "member_id_text",
            "name": "MemberID/UserID (Text)",
            "description": "The ID of the specific member or user to filter for (optional).",
            "type": "TEXT"
        },
        {
            "id": "channel_id_name_text",
            "name": "Channel ID/Name (Text)",
            "description": "The ID or name of the channel to filter for (optional).",
            "type": "TEXT"
        },
  {
            "id": "debug_mode",
            "name": "Debug Mode",
            "description": "Enable or disable debug logging.",
            "type": "CHECKBOX"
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
            "id": "message_reaction",
            "name": "Message Reaction",
            "description": "Type: Object\n\nDescription: The message reaction the user was added.",
            "types": ["object"]
        },
        {
            "id": "user",
            "name": "User",
            "description": "Type: Object\n\nDescription: The user who added the reaction to the message.",
            "types": ["object"]
        },
        {
            "id": "member",
            "name": "Member",
            "description": "Type: Object\n\nDescription: The member who added the reaction to the message.",
            "types": ["object"]
        },
        {
            "id": "channel",
            "name": "Channel",
            "description": "Type: Object\n\nDescription: The channel where the reaction was added.",
            "types": ["object"]
        },
        {
            "id": "message",
            "name": "Message",
            "description": "Type: Object\n\nDescription: The message where the reaction was added.",
            "types": ["object"]
        },
        {
            "id": "server",
            "name": "Server",
            "description": "Type: Object\n\nDescription: The server where the reaction was added.",
            "types": ["object"]
        },
        {
            "id": "roles",
            "name": "Roles",
            "description": "Type: List\n\nDescription: The roles of the member who added the reaction.",
            "types": ["list"]
        },
        {
            "id": "member_permissions",
            "name": "Member Permissions",
            "description": "Type: Object\n\nDescription: The permissions of the member who added the reaction.",
            "types": ["object"]
        }
    ],
    
    code(cache) {
        this.events.on("messageReactionAdd", (message_reaction, user) => {
            const userType = this.GetOptionValue("user_type", cache) || "all";
            const specificUser = this.GetOptionValue("specific_user", cache);
            let memberId = this.GetInputValue("member_id", cache) || this.GetOptionValue("member_id_text", cache);
            const channelIdName = this.GetInputValue("channel_id_name", cache) || this.GetOptionValue("channel_id_name_text", cache);
            const channelType = this.GetOptionValue("channel_type", cache) || "all";
            let emojiFilter = this.GetInputValue("emoji_filter", cache) || this.GetOptionValue("emoji_text", cache);
            const debugMode = this.GetOptionValue("debug_mode", cache);
            
            const isBot = user.bot;
            
            if (debugMode) {
                console.log(`Reaction added by user: ${user.tag}, Is bot: ${isBot}`);
                console.log(`User Type Filter: ${userType}, Specific User: ${specificUser}, Member ID: ${memberId}`);
                console.log(`Channel ID/Name: ${channelIdName}, Channel Type: ${channelType}`);
                console.log(`Emoji Filter: ${emojiFilter}`);
            }

            if (userType === "bot" && !isBot) {
                if (debugMode) console.log("User type is bot, but user is not a bot. Ignoring.");
                return;
            }
            if (userType === "member" && isBot) {
                if (debugMode) console.log("User type is member, but user is a bot. Ignoring.");
                return;
            }
            
            if (specificUser && user.id !== memberId) {
                if (debugMode) console.log("Specific user is enabled, but user ID does not match. Ignoring.");
                return;
            }
            
            if (channelIdName && channelType !== 'all') {
                const channel = message_reaction.message.channel;
                const channelId = channel.id;
                const channelName = channel.name;

                let channelMatch = false;

                switch (channelType) {
                    case "id":
                        channelMatch = channelId === channelIdName;
                        break;
                    case "name":
                        channelMatch = channelName === channelIdName;
                        break;
                    default: // "all"
                        channelMatch = (channelType === 'all') || (channelId === channelIdName) || (channelName === channelIdName);
                        break;
                }

                if (!channelMatch) {
                    if (debugMode) console.log("Channel does not match filter. Ignoring.");
                    return;
                }
            }
   
            if (emojiFilter) {
                const emojiName = message_reaction.emoji.name;
                const emojiId = message_reaction.emoji.id;
                const emojiTag = message_reaction.emoji.toString();

                let emojiMatch = false;

                if (emojiName) {
                    emojiMatch = emojiName === emojiFilter;
                }
                if (!emojiMatch && emojiId) {
                    emojiMatch = emojiId === emojiFilter;
                }
                if (!emojiMatch && emojiTag) {
                    emojiMatch = emojiTag === emojiFilter;
                }

                if (!emojiMatch) {
                    if (debugMode) console.log("Emoji does not match filter. Ignoring.");
                    return;
                }
            }
            
            message_reaction.message.guild.members.fetch(user.id).then(member => {
                this.StoreOutputValue(message_reaction, "message_reaction", cache);
                this.StoreOutputValue(user, "user", cache);
                this.StoreOutputValue(member, "member", cache);
                this.StoreOutputValue(message_reaction.message.channel, "channel", cache);
                this.StoreOutputValue(message_reaction.message, "message", cache);
                this.StoreOutputValue(message_reaction.message.guild, "server", cache);
                this.StoreOutputValue(Array.from(member.roles.cache.values()), "roles", cache);
                this.StoreOutputValue(member.permissions, "member_permissions", cache);
                this.RunNextBlock("action", cache);
            }).catch(console.error);
        });
    }
};