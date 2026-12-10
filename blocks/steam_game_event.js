module.exports = {
    name: "Steam Game Events [Event]",

    description: "Triggers when a game posts a new event on Steam: updates, news, in-game events, sales, streams.",

    auto_execute: true,

    category: "Steam",

    inputs: [],

    options: [
        {
            "id": "games",
            "name": "Games",
            "description": "Description: The games to watch, as app ID or store URL. (Can be multiple, split using \",\")",
            "type": "TEXT"
        },
        {
            "id": "event_type",
            "name": "Event Type",
            "description": "Description: Which Steam events trigger this event.",
            "type": "SELECT",
            "options": {
                "all": "All Events",
                "update": "Updates & Patch Notes",
                "ingame": "In-Game Events",
                "news": "News",
                "release": "Releases (Game, DLC, Beta)",
                "sale": "Sales",
                "stream": "Streams & Broadcasts"
            }
        },
        {
            "id": "language",
            "name": "Language",
            "description": "Description: The language of the Steam texts.",
            "type": "SELECT",
            "options": {
                "german": "German",
                "english": "English",
                "french": "French",
                "italian": "Italian",
                "koreana": "Korean",
                "spanish": "Spanish",
                "schinese": "Chinese (Simplified)",
                "tchinese": "Chinese (Traditional)",
                "russian": "Russian",
                "japanese": "Japanese",
                "portuguese": "Portuguese",
                "polish": "Polish",
                "danish": "Danish",
                "dutch": "Dutch",
                "swedish": "Swedish",
                "czech": "Czech",
                "turkish": "Turkish",
                "brazilian": "Portuguese (Brazil)",
                "ukrainian": "Ukrainian"
            }
        },
        {
            "id": "interval",
            "name": "Check Interval (Minutes)",
            "description": "Description: How often to check Steam. At least 5 minutes.",
            "type": "NUMBER",
            "defaultValue": 10
        },
        {
            "id": "max_length",
            "name": "Max. Text Length",
            "description": "Description: Longer texts are cut off (an embed description allows 4096 characters). 0 = unlimited.",
            "type": "NUMBER",
            "defaultValue": 4000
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
            "description": "Type: Text\n\nDescription: The title of the event.",
            "types": ["text", "undefined"]
        },
        {
            "id": "text",
            "name": "Text",
            "description": "Type: Text\n\nDescription: The text of the event (Markdown).",
            "types": ["text", "undefined"]
        },
        {
            "id": "type",
            "name": "Event Type",
            "description": "Type: Text\n\nDescription: The type of the event: update, ingame, news, release, sale, stream or other.",
            "types": ["text", "undefined"]
        },
        {
            "id": "url",
            "name": "Event URL",
            "description": "Type: Text\n\nDescription: The URL of the event.",
            "types": ["text", "undefined"]
        },
        {
            "id": "image",
            "name": "Image URL",
            "description": "Type: Text\n\nDescription: The URL of the event image, otherwise of the game.",
            "types": ["text", "undefined"]
        },
        {
            "id": "start_date",
            "name": "Start Date",
            "description": "Type: Date\n\nDescription: The date when the event starts.",
            "types": ["date", "undefined"]
        },
        {
            "id": "end_date",
            "name": "End Date",
            "description": "Type: Date\n\nDescription: The date when the event ends.",
            "types": ["date", "undefined"]
        },
        {
            "id": "name",
            "name": "Game Name",
            "description": "Type: Text\n\nDescription: The name of the game.",
            "types": ["text", "undefined"]
        },
        {
            "id": "app_id",
            "name": "App ID",
            "description": "Type: Text\n\nDescription: The Steam app ID of the game.",
            "types": ["text", "undefined"]
        },
        {
            "id": "store_url",
            "name": "Store URL",
            "description": "Type: Text\n\nDescription: The URL of the store page.",
            "types": ["text", "undefined"]
        }
    ],

    async code(cache) {
        const option = (id) => String(this.GetOptionValue(id, cache) ?? "").trim();
        const language = option("language") || "german";
        const getJson = async (url) => {
            const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
            if (response.status === 429) throw new Error("Steam request limit reached");
            if (!response.ok) throw new Error(`Steam: HTTP ${response.status}`);
            return response.json();
        };
        const ids = [...new Set(option("games").split(/[,\n]/).map((entry) => entry.trim()).filter(Boolean).flatMap((entry) => {
            const id = entry.match(/^\d+$/)?.[0] ?? entry.match(/\/app\/(\d+)/)?.[1];
            if (!id) console.warn(`Steam Game Events: "${entry}" is not an app ID or store URL`);
            return id ? [id] : [];
        }))];
        if (ids.length === 0) return console.warn("Steam Game Events: no game to watch");
        const eventType = option("event_type") || "all";
        const maxLength = option("max_length") !== "" && Number.isFinite(Number(option("max_length"))) ? Number(option("max_length")) : 4000;
        const startedAt = Date.now() / 1000;

        // numbers of the Steam event types
        const TYPES = { update: [12, 13, 14], ingame: [2, 22, 23, 24, 25, 26, 31, 32, 33, 35], news: [28], release: [10, 15, 16, 29, 30], sale: [20, 21], stream: [11, 17, 18, 19] };
        const typeOf = (event) => Object.keys(TYPES).find((type) => TYPES[type].includes(event.event_type)) ?? "other";
        // order of the translated images in the event data
        const languageIndex = ["english", "german", "french", "italian", "koreana", "spanish", "schinese", "tchinese", "russian", "thai", "japanese", "portuguese", "polish", "danish", "dutch", "finnish", "norwegian", "swedish", "hungarian", "czech", "romanian", "turkish", "brazilian", "bulgarian", "greek", "arabic", "ukrainian"].indexOf(language);

        const trimLineEnd = (line) => {
            let end = line.length;
            while (end > 0 && (line[end - 1] === " " || line[end - 1] === "\t")) end--;
            return line.slice(0, end);
        };
        // Steam BBCode -> Discord Markdown
        const toMarkdown = (text) => String(text ?? "")
            .replaceAll("\r\n", "\n")
            .replace(/\[img[^\]]*\][\s\S]*?\[\/img\]|\[previewyoutube[^\]]*\][\s\S]*?\[\/previewyoutube\]|\[video[^\]]*\][\s\S]*?\[\/video\]/gi, "")
            .replace(/\[h[1-6][^\]]*\]([\s\S]*?)\[\/h[1-6]\]/gi, (_, title) => {
                const plain = title.replace(/\[\/?b\]/gi, "").trim();
                return plain ? `\n**${plain}**\n` : "";
            })
            .replace(/\[url=([^\]]*)\]([\s\S]*?)\[\/url\]/gi, (_, target, label) => {
                const url = target.replace(/^"/, "").split('"')[0];
                const plain = label.replace(/\[[^[\]]*\]/g, "").trim();
                return plain ? `[${plain}](${url})` : "";
            })
            .replace(/\[b\]\s*\[\/b\]/gi, "").replace(/\[\/?b\]/gi, "**").replace(/\[\/?i\]/gi, "*").replace(/\[\/?u\]/gi, "__").replace(/\[\/?strike\]/gi, "~~")
            .split(/\[\*\]\s*(?:\[p[^\]]*\])?/i)
            .map((part, index, parts) => index < parts.length - 1 ? trimLineEnd(part).replace(/\n$/, "") : part)
            .join("\n- ").replaceAll("[/*]", "")
            .replace(/\[\/p\]/gi, "\n").replace(/\[(?:hr|\/hr)\]/gi, "\n")
            .replace(/\[\/?(?:p|list|olist|quote|code|noparse|table|tr|th|td|spoiler|carousel|expand|dynamiclink|c|color|size|center|sticker|emoticon)(?:[ =][^\]]*)?\]/gi, "")
            .replace(/\\([[\]])/g, "$1")
            .split("\n").map(trimLineEnd).join("\n").replace(/\n{3,}/g, "\n\n").trim();

        // the events do not contain the name and image of the game
        const games = new Map();
        const loadGame = async (id) => {
            if (!games.has(id)) {
                const data = await getJson(`https://store.steampowered.com/api/appdetails?appids=${id}&filters=basic&l=${language}`).catch(() => undefined);
                if (data?.[id]?.success) games.set(id, data[id].data);
            }
            return games.get(id);
        };
        const imageOf = (event) => {
            try {
                const data = JSON.parse(event.jsondata);
                const file = [data.localized_capsule_image, data.localized_title_image].filter(Array.isArray).map((images) => images[languageIndex] ?? images.find(Boolean)).find(Boolean);
                return file ? `https://clan.akamai.steamstatic.com/images/${BigInt(event.clan_steamid) & 0xffffffffn}/${file}` : undefined;
            } catch {
                return undefined;
            }
        };

        const known = new Map();
        const checkGame = async (id) => {
            const response = await fetch(`https://store.steampowered.com/events/ajaxgetpartnereventspageable/?clan_accountid=0&appid=${id}&offset=0&count=20&l=${language}`, { signal: AbortSignal.timeout(20_000) });
            if (response.status === 400) throw new Error("game not found or without Steam events");
            if (!response.ok) throw new Error(`Steam: HTTP ${response.status}`);
            const events = (await response.json()).events;
            if (!Array.isArray(events)) throw new Error("no events received");
            const visible = events.filter((event) => event.published !== 0 && !event.hidden);
            const seen = known.get(id);
            // the first check only remembers the existing events
            if (!seen) return known.set(id, new Set(visible.map((event) => event.gid)));

            for (const event of visible.filter((entry) => !seen.has(entry.gid)).reverse()) {
                const type = typeOf(event);
                // old events move up when a newer one is deleted
                const isOld = Math.max(event.rtime32_start_time ?? 0, event.rtime32_visibility_start ?? 0, event.announcement_body?.posttime ?? 0) < startedAt - 86_400;
                if (isOld || (eventType !== "all" && eventType !== type)) {
                    seen.add(event.gid);
                    continue;
                }
                const game = await loadGame(id);
                seen.add(event.gid);
                const text = toMarkdown(event.announcement_body?.body);
                this.StoreOutputValue(event.announcement_body?.headline || event.event_name, "title", cache);
                this.StoreOutputValue(maxLength > 0 && text.length > maxLength ? `${text.slice(0, Math.max(maxLength - 1, 0))}…` : text, "text", cache);
                this.StoreOutputValue(type, "type", cache);
                this.StoreOutputValue(`https://store.steampowered.com/news/app/${id}/view/${event.gid}`, "url", cache);
                this.StoreOutputValue(imageOf(event) ?? game?.header_image, "image", cache);
                this.StoreOutputValue(event.rtime32_start_time ? new Date(event.rtime32_start_time * 1000) : undefined, "start_date", cache);
                this.StoreOutputValue(event.rtime32_end_time ? new Date(event.rtime32_end_time * 1000) : undefined, "end_date", cache);
                this.StoreOutputValue(game?.name, "name", cache);
                this.StoreOutputValue(id, "app_id", cache);
                this.StoreOutputValue(`https://store.steampowered.com/app/${id}`, "store_url", cache);
                this.RunNextBlock("action", cache);
            }
        };
        const checks = ids.map((id) => [id, () => checkGame(id)]);

        let isChecking = false;
        const errors = new Map();
        const run = async () => {
            if (isChecking) return;
            isChecking = true;
            for (const [key, task] of checks) {
                try {
                    await task();
                    errors.delete(key);
                } catch (error) {
                    // the same problem is only reported once
                    if (errors.get(key) !== error.message) console.warn(`Steam Game Events${key ? ` (${key})` : ""}: ${error.message}`);
                    errors.set(key, error.message);
                }
            }
            isChecking = false;
        };

        // a restart of the workflows removes the listeners of the blocks: without its marker this timer ends
        const marker = Symbol("steam_game_event");
        this.events.on(marker, () => {});
        const interval = Number(option("interval")) || 10;
        const timer = setInterval(() => {
            if (this.events.listenerCount(marker) === 0) return clearInterval(timer);
            void run();
        }, Math.min(Math.max(interval, 5), 1440) * 60_000);
        timer.unref();
        void run();
    }
}
