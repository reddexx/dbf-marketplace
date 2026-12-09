module.exports = {
    name: "Steam Release [Event]",

    description: "Triggers when a game is released on Steam.",

    auto_execute: true,

    category: "Steam",

    inputs: [],

    options: [
        {
            "id": "games",
            "name": "Games",
            "description": "Description: The games to watch, as app ID or store URL. (Can be multiple, split using \",\") Empty = every game that appears in the \"New Releases\" of the store.",
            "type": "TEXT"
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
            "id": "country",
            "name": "Country",
            "description": "Description: Country code for prices and currency, e.g. \"de\", \"at\", \"us\".",
            "type": "TEXT",
            "defaultValue": "de"
        },
        {
            "id": "interval",
            "name": "Check Interval (Minutes)",
            "description": "Description: How often to check Steam. At least 5 minutes.",
            "type": "NUMBER",
            "defaultValue": 15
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
            "id": "name",
            "name": "Name",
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
            "id": "url",
            "name": "Store URL",
            "description": "Type: Text\n\nDescription: The URL of the store page.",
            "types": ["text", "undefined"]
        },
        {
            "id": "image",
            "name": "Image URL",
            "description": "Type: Text\n\nDescription: The URL of the header image.",
            "types": ["text", "undefined"]
        },
        {
            "id": "description",
            "name": "Description",
            "description": "Type: Text\n\nDescription: The short description of the game.",
            "types": ["text", "undefined"]
        },
        {
            "id": "price",
            "name": "Price",
            "description": "Type: Text\n\nDescription: The current price with currency, e.g. \"59,99€\".",
            "types": ["text", "undefined"]
        },
        {
            "id": "release_date",
            "name": "Release Date",
            "description": "Type: Text\n\nDescription: The release date as shown in the store.",
            "types": ["text", "undefined"]
        },
        {
            "id": "developers",
            "name": "Developers",
            "description": "Type: List\n\nDescription: The developers of the game.",
            "types": ["list", "undefined"]
        },
        {
            "id": "publishers",
            "name": "Publishers",
            "description": "Type: List\n\nDescription: The publishers of the game.",
            "types": ["list", "undefined"]
        },
        {
            "id": "genres",
            "name": "Genres",
            "description": "Type: List\n\nDescription: The genres of the game.",
            "types": ["list", "undefined"]
        }
    ],

    async code(cache) {
        const option = (id) => String(this.GetOptionValue(id, cache) ?? "").trim();
        const language = option("language") || "german";
        const country = /^[a-z]{2}$/i.test(option("country")) ? option("country").toLowerCase() : "de";
        const getJson = async (url) => {
            const response = await fetch(url, { signal: AbortSignal.timeout(20_000) });
            if (response.status === 429) throw new Error("Steam request limit reached");
            if (!response.ok) throw new Error(`Steam: HTTP ${response.status}`);
            return response.json();
        };
        const decode = (text) => String(text ?? "").replace(/<[^>]*>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").trim();
        const loadGame = async (id) => {
            const data = await getJson(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=${country}&l=${language}`);
            // Steam answers with "null" instead of an error when there are too many requests
            if (!data) throw new Error("Steam request limit reached");
            return data[id]?.success ? data[id].data : undefined;
        };
        const ids = [...new Set(option("games").split(/[,\n]/).map((entry) => entry.trim()).filter(Boolean).flatMap((entry) => {
            const id = entry.match(/^\d+$/)?.[0] ?? entry.match(/\/app\/(\d+)/)?.[1];
            if (!id) console.warn(`Steam Release Event: "${entry}" is not an app ID or store URL`);
            return id ? [id] : [];
        }))];
        if (ids.length === 0 && option("games")) return;

        const fire = (game) => {
            this.StoreOutputValue(game.name, "name", cache);
            this.StoreOutputValue(String(game.steam_appid), "app_id", cache);
            this.StoreOutputValue(`https://store.steampowered.com/app/${game.steam_appid}`, "url", cache);
            this.StoreOutputValue(game.header_image, "image", cache);
            this.StoreOutputValue(decode(game.short_description), "description", cache);
            this.StoreOutputValue(game.price_overview?.final_formatted ?? (game.is_free ? (language === "german" ? "Kostenlos" : "Free") : undefined), "price", cache);
            this.StoreOutputValue(game.release_date?.date || undefined, "release_date", cache);
            this.StoreOutputValue(game.developers ?? [], "developers", cache);
            this.StoreOutputValue(game.publishers ?? [], "publishers", cache);
            this.StoreOutputValue((game.genres ?? []).map((genre) => genre.description), "genres", cache);
            this.RunNextBlock("action", cache);
        };

        // watched games: "coming soon" of the last check; released games need no further checks
        const isUpcoming = new Map();
        const checkGame = async (id) => {
            if (isUpcoming.get(id) === false) return;
            const game = await loadGame(id);
            if (!game) throw new Error(`not found or not available in "${country}"`);
            const wasUpcoming = isUpcoming.get(id);
            isUpcoming.set(id, Boolean(game.release_date?.coming_soon));
            if (wasUpcoming && !isUpcoming.get(id)) fire(game);
        };

        // the "New Releases" of the store; the first check only remembers them
        let known = null;
        const checkNewReleases = async () => {
            const data = await getJson(`https://store.steampowered.com/api/featuredcategories?cc=${country}&l=${language}`);
            const items = data?.new_releases?.items;
            if (!Array.isArray(items)) throw new Error("no new releases received");
            const found = items.filter((item) => item.type === 0).map((item) => String(item.id));
            if (!known) {
                if (found.length > 0) known = new Set(found);
                return;
            }
            for (const id of found.filter((entry) => !known.has(entry)).reverse()) {
                const game = await loadGame(id);
                known.add(id);
                if (game) fire(game);
            }
        };
        const checks = ids.length > 0 ? ids.map((id) => [id, () => checkGame(id)]) : [["", checkNewReleases]];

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
                    if (errors.get(key) !== error.message) console.warn(`Steam Release Event${key ? ` (${key})` : ""}: ${error.message}`);
                    errors.set(key, error.message);
                }
            }
            isChecking = false;
        };

        // a restart of the workflows removes the listeners of the blocks: without its marker this timer ends
        const marker = `steam_release_event_${Date.now()}_${Math.random()}`;
        this.events.on(marker, () => {});
        const interval = Number(option("interval")) || 15;
        const timer = setInterval(() => {
            if (this.events.listenerCount(marker) === 0) return clearInterval(timer);
            run();
        }, Math.min(Math.max(interval, 5), 1440) * 60_000);
        timer.unref();
        run();
    }
}
