module.exports = {
    name: "Get warframe info",

    description: "get Information to Warframe",


    category: "Internet Stuff",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
    ],

    options: [
        {
            "id": "WarFrameoption",
            "name": "Option",
            "description": "Description: Select the Option",
            "type": "SELECT",
            "options": {
                1: "alert",
                2: "cycleCetus",
                3: "cycleEarth",
                4: "conclaveChallenges",
                5: "dailyDeals",
                6: "darkSectors",
                7: "events",
                8: "fissures",
                9: "invasions",
                10: "news",
                11: "sorties",
                12: "syndicateMissions",
                13: "voidTrader",
            }
        }
    ],

    outputs: [
        {
            "id": "action",
            "name": "action",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "result",
            "name": "object",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["object", "undefined"]
        },
    ],

    async code(cache) {
        const Warframe = await this.require("warframe.js");
        const WarframeOption = parseInt(this.GetOptionValue("WarFrameoption", cache));

        let options = {platform: "pc"};

        
        const WF = new Warframe(options);
        


       switch(WarframeOption) {
        case 1:
            let alerts = await WF.alerts;
            this.StoreOutputValue(alerts, "result", cache);
        break;

        case 2:
            let cycleCetus = await WF.cycleCetus;
            this.StoreOutputValue(cycleCetus, "result", cache);
        break;

        case 3:
            let cycleEarth = await WF.cycleEarth;
            this.StoreOutputValue(cycleEarth, "result", cache);
        break;

        case 4:
            let conclaveChallenges = await WF.conclaveChallenges;
            this.StoreOutputValue(conclaveChallenges, "result", cache);
        break;

        case 5:
            let dailyDeals = await WF.dailyDeals;
            this.StoreOutputValue(dailyDeals, "result", cache);
        break;

        case 6:
            let darkSectors = await WF.darkSectors;
            this.StoreOutputValue(darkSectors, "result", cache);
        break;

        case 7: 
            let events = await WF.events;
            await this.StoreOutputValue(events, "result", cache);
        break;

        case 8:
            let fissures = await WF.fissures;
            this.StoreOutputValue(fissures, "result", cache);
        break;

        case 9:
            let invasions = await WF.invasions;
            this.StoreOutputValue(invasions, "result", cache);
        break;

        case 10:
            let news = await WF.news;
            this.StoreOutputValue(news, "result", cache);
        break;

        case 11:
            let sorties = await WF.sorties;
            this.StoreOutputValue(sorties, "result", cache);
        break;

        case 12:
            let syndicateMissions = await WF.syndicateMissions;
            this.StoreOutputValue(syndicateMissions, "result", cache);
        break;

        case 13:
            let voidTrader = await WF.voidTrader;
            this.StoreOutputValue(voidTrader, "result", cache);
        break;
       }
    
       this.RunNextBlock("action", cache);
    }
}