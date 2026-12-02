module.exports = {
    name: "YouTube Live Stream [Event]",

    description: "Triggers an event when a YouTube channel starts or stops streaming.",

    auto_execute: true,

    category: "Internet Stuff",

    inputs: [
        {
            "id": "id",
            "name": "Channel ID",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The ID of the channel.",
            "types": ["text", "unspecified"],
            "required": true
        }
    ],

    options: [],

    outputs: [
        {
            "id": "start",
            "name": "Stream Start",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "end",
            "name": "Stream End",
            "description": "Type: Action\n\nDescription: Executes the following blocks when this block finishes its task.",
            "types": ["action"]
        },
        {
            "id": "title",
            "name": "Stream Title",
            "description": "Type: Text, Undefined\n\nDescription: The Title of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "link",
            "name": "Stream URL",
            "description": "Type: Text, Undefined\n\nDescription: The URL of the stream.",
            "types": ["text", "undefined"]
        },
        {
            "id": "author",
            "name": "Channel Name",
            "description": "Type: Text, Undefined\n\nDescription: The Name of the channel.",
            "types": ["text", "undefined"]
        },
        {
            "id": "channel",
            "name": "Channel URL",
            "description": "Type: Text, Undefined\n\nDescription: The URL of the channel.",
            "types": ["text", "undefined"]
        },
        {
            "id": "thumb",
            "name": "Thumbnail URL",
            "description": "Type: Text, Undefined\n\nDescription: The Name of the channel.",
            "types": ["text", "undefined"]
        }
    ],

    code(cache) {
        const channelid = this.GetInputValue("id", cache);
        const channel = 'https://www.youtube.com/channel/' + channelid;
        const decode = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
        let stream = null;

        const run = (port, { id, title, author }) => {
            this.StoreOutputValue(title, "title", cache);
            this.StoreOutputValue('https://www.youtube.com/watch?v=' + id, "link", cache);
            this.StoreOutputValue(author, "author", cache);
            this.StoreOutputValue(channel, "channel", cache);
            this.StoreOutputValue(`https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, "thumb", cache);
            this.RunNextBlock(port, cache);
        };
        const check = async () => {
            const response = await fetch(channel + '/live', { headers: { "Accept-Language": "en", Cookie: "SOCS=CAI" } });
            if (!response.ok) throw new Error(`YouTube Stream Event: HTTP ${response.status}`);
            const html = await response.text();
            const id = (html.match(/<link rel="canonical" href="https:\/\/www\.youtube\.com\/watch\?v=([\w-]+)"/) || [])[1];
            const isLive = Boolean(id) && /"isLive":true|"isLiveNow":true/.test(html);
            if (isLive && !stream) {
                stream = {
                    id,
                    title: decode((html.match(/<meta name="title" content="([^"]*)"/) || [])[1] ?? ""),
                    author: decode((html.match(/<link itemprop="name" content="([^"]*)"/) || [])[1] ?? "")
                };
                run("start", stream);
            } else if (!isLive && stream) {
                const ended = stream;
                stream = null;
                run("end", ended);
            }
        };
        const loop = () => check().catch((error) => console.warn(error.message)).finally(() => setTimeout(loop, 60_000).unref());

        loop();
    }
}