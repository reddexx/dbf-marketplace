module.exports = {
    name: "Get Server Usage Info",

    description: "Gets the Server information.",

    category: "Extra Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        }
    ],

    options: [
        {
            "id": "info",
            "name": "System Info",
            "description": "Description: The bot information to get.",
            "type": "SELECT",
            "options": {
                1: "CPU Usage",
                2: "Memory Usage"
            }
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
            "id": "result",
            "name": "Result",
            "description": "Type: Unspecified\n\nDescription: The information obtained from the bot.",
            "types": ["unspecified"]
        }
    ],

    async code(cache) {
        var pidusage = await this.require('pidusage');
        let usageoption = this.GetOptionValue("info", cache);
        const stats = await pidusage(process.pid, cache);

        console.log(stats);
        let resultserver;
        switch(usageoption) {
            case 1:
                resultserver = await stats.cpu;
                break;
            case 2:
                resultserver = await stats.memory;
                break;
        }

        this.StoreOutputValue(resultserver, "result", cache);
        this.RunNextBlock("action", cache);
    
    }
}