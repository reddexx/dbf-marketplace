module.exports = {
    name: "YouTube Video Upload [Event]",

    description: "Triggers when a Channel Uploads a Video",

    auto_execute: true,

    category: "Internet Stuff",

    inputs: [],

    options: [
        {
            "id": "channel_id",
            "name": "Channel IDs",
            "description": "Acceptable Types: Text\n\nDescription: The IDs of the channel.(Can be multiple, split using \"\,\")",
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
            "id": "title",
            "name": "Title",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the Video.",
            "types": ["text", "undefined"]
        },
        {
            "id": "url",
            "name": "Video URL",
            "description": "Type: Text, Undefined\n\nDescription: The URL of the Video.",
            "types": ["text", "undefined"]
        },
        {
            "id": "id",
            "name": "Video ID",
            "description": "Type: Text, Undefined\n\nDescription: The ID of the Video.",
            "types": ["text", "undefined"]
        },
        {
            "id": "channelname",
            "name": "Channel Name",
            "description": "Type: Text, Undefined\n\nDescription: The Name of the channel.",
            "types": ["text", "undefined"]
        },
        {
            "id": "channelid",
            "name": "Channel ID",
            "description": "Type: Text, Undefined\n\nDescription: The ID of the channel.",
            "types": ["text", "undefined"]
        },
        {
            "id": "channelurl",
            "name": "Channel URL",
            "description": "Type: Text, Undefined\n\nDescription: The URL of the channel.",
            "types": ["text", "undefined"]
        },
        {
            "id": "thumb",
            "name": "Thumbnail URL",
            "description": "Type: Text, Undefined\n\nDescription: The Thumbnail URL of the Video that was uploaded.",
            "types": ["text", "undefined"]
        },
        {
            "id": "released",
            "name": "Release Date",
            "description": "Type: Date, Undefined\n\nDescription: The Date when the Video released.",
            "types": ["date", "undefined"]
        }
    ],

    async code(cache) {
        const ids = String(this.GetOptionValue("channel_id", cache) ?? "").split(",").map((id) => id.trim()).filter(Boolean);
        const decode = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
        const known = new Map();

        const check = async (channelId) => {
            const response = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`);
            if (!response.ok) throw new Error(`YouTube Video Event: HTTP ${response.status} (${channelId})`);
            const xml = await response.text();
            const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, entry]) => {
                const tag = (name) => decode((entry.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`)) || [])[1] ?? "");
                return { id: tag("yt:videoId"), title: tag("title"), author: tag("name"), released: new Date(tag("published")) };
            });
            const seen = known.get(channelId);
            known.set(channelId, new Set([...(seen ?? []), ...videos.map((video) => video.id)]));
            // the first check only remembers the existing videos
            if (!seen) return;
            videos.filter((video) => !seen.has(video.id)).reverse().forEach((video) => {
                this.StoreOutputValue(video.title, "title", cache)
                this.StoreOutputValue(`https://www.youtube.com/watch?v=${video.id}`, "url", cache)
                this.StoreOutputValue(video.id, "id", cache)
                this.StoreOutputValue(video.author, "channelname", cache)
                this.StoreOutputValue(channelId, "channelid", cache)
                this.StoreOutputValue(`https://www.youtube.com/channel/${channelId}`, "channelurl", cache)
                this.StoreOutputValue(`https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`, "thumb", cache)
                this.StoreOutputValue(video.released, "released", cache)
                this.RunNextBlock("action", cache)
            });
        };
        const checkAll = () => ids.forEach((id) => check(id).catch((error) => console.warn(error.message)));

        checkAll();
        setInterval(checkAll, 60_000).unref();
    }
}