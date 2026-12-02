module.exports = {
    name: "Synchronize Role Permissions in Channel with Basic Permissions",

    description: "Synchronizes the global permissions of a role with the channel permissions and ensures basic permissions are set.",

    category: "Channel Permissions",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "channel",
            "name": "Channel",
            "description": "Acceptable Types: Object\n\nDescription: The channel where the role's permissions will be synchronized.",
            "types": ["object"],
            "required": true
        },
        {
            "id": "role",
            "name": "Role",
            "description": "Acceptable Types: Object\n\nDescription: The role whose global permissions will be synchronized with the channel.",
            "types": ["object"],
            "required": true
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Type: Action\n\nDescription: Executes the next block after role permissions are synchronized.",
            "types": ["action"]
        }
    ],

    async code(cache) {
        const channel = this.GetInputValue("channel", cache);
        const role = this.GetInputValue("role", cache);

        await channel.permissionOverwrites.edit(role, {
            ViewChannel: true,
            SendMessages: true,
            ReadMessageHistory: true
        });
        this.RunNextBlock("action", cache);
    }
};
