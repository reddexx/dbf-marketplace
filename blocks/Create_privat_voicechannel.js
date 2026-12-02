module.exports = {
    name: "Create private voice channel",
    description: "Creates a private voice channel and copies the permissions of the created random role to up to 5 optional roles.",
    category: "Channel Management",

    inputs: [
        {
            id: "action",
            name: "Action",
            description: "Accepted types: Action\n\nDescription: Executes this block.",
            types: ["action"],
            required: true
        },
        {
            id: "channel_name",
            name: "Channel Name",
            description: "Accepted types: Text\n\nDescription: The name of the voice channel to be created.",
            types: ["text"],
            required: true
        },
        {
            id: "category",
            name: "Channel Category",
            description: "Accepted types: Object\n\nDescription: The category under which the voice channel should be created.",
            types: ["object"]
        },
        {
            id: "member",
            name: "Member",
            description: "Accepted types: Object\n\nDescription: The member who will receive the random role.",
            types: ["object"],
            required: true
        },
        {
            id: "server",
            name: "Server",
            description: "Accepted types: Object\n\nDescription: The server on which the channel will be created.",
            types: ["object"],
            required: true
        },
        {
            id: "role1",
            name: "Role 1",
            description: "Accepted types: Object\n\nDescription: The first role to which permissions will be copied. (Optional)",
            types: ["object"]
        },
        {
            id: "role2",
            name: "Role 2",
            description: "Accepted types: Object\n\nDescription: The second role. (Optional)",
            types: ["object"]
        },
        {
            id: "role3",
            name: "Role 3",
            description: "Accepted types: Object\n\nDescription: The third role. (Optional)",
            types: ["object"]
        },
        {
            id: "role4",
            name: "Role 4",
            description: "Accepted types: Object\n\nDescription: The fourth role. (Optional)",
            types: ["object"]
        },
        {
            id: "role5",
            name: "Role 5",
            description: "Accepted types: Object\n\nDescription: The fifth role. (Optional)",
            types: ["object"]
        }
    ],

    outputs: [
        {
            id: "action",
            name: "Action",
            description: "Type: Action\n\nDescription: Executes the next blocks after completion.",
            types: ["action"]
        },
        {
            id: "rollen_name",
            name: "Role Name",
            description: "Type: Text\n\nDescription: The name of the created random role.",
            types: ["text"]
        },
        {
            id: "voice_channel",
            name: "Voice Channel",
            description: "Type: Object\n\nDescription: The created voice channel.",
            types: ["object"]
        },
        {
            id: "role",
            name: "Random Role",
            description: "Type: Object\n\nDescription: The created random role.",
            types: ["object"]
        }
    ],

    async code(cache) {
        const { ChannelType, PermissionsBitField } = require("discord.js");

        const server = this.GetInputValue("server", cache);
        const channelName = this.GetInputValue("channel_name", cache);
        const category = this.GetInputValue("category", cache);
        const member = this.GetInputValue("member", cache);
        
        const characters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
        let sixDigitRandomNumberChar = '';

        for (let i = 0; i < 6; i++) {
            const randomIndex = Math.floor(Math.random() * characters.length);
            sixDigitRandomNumberChar += characters[randomIndex];
        }

        // Create the random role
        const randomRole = await server.roles.create({
            name: `${sixDigitRandomNumberChar}`,
            permissions: new PermissionsBitField(["ViewChannel", "SendMessages"]),
            reason: "Created random role for voice channel"
        });

        // Add the random role to the member
        await member.roles.add(randomRole);

        // Collect the optional roles
        const roles = [
            this.GetInputValue("role1", cache),
            this.GetInputValue("role2", cache),
            this.GetInputValue("role3", cache),
            this.GetInputValue("role4", cache),
            this.GetInputValue("role5", cache)
        ].filter(role => role);  // Filter out non-provided roles

        // Create the voice channel with permissions
        const voiceChannel = await server.channels.create({
            name: channelName,
            type: ChannelType.GuildVoice, // Voice channel
            parent: category ? category.id : null, // Set the category if provided
            permissionOverwrites: [
                {
                    id: randomRole.id,
                    allow: ["ViewChannel", "Connect"] // Permissions for the random role
                },
                ...roles.map(role => ({
                    id: role.id,
                    allow: ["ViewChannel", "Connect"] // Permissions for optional roles
                })),
                {
                    id: server.id, // Server ID to set permissions for all members
                    deny: ["ViewChannel"] // Deny view for server members
                }
            ]
        });

        // Store the results
        this.StoreOutputValue(randomRole.name, "rollen_name", cache);
        this.StoreOutputValue(voiceChannel, "voice_channel", cache);
        this.StoreOutputValue(randomRole, "role", cache);

        // Execute the next block
        this.RunNextBlock("action", cache);
    }
}