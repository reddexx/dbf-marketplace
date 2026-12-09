module.exports = {
    name: "Steam Sale [Event]",

    description: "Triggers when a game is discounted on Steam.",

    auto_execute: true,

    category: "Steam",

    inputs: [],

    options: [
        {
            "id": "games",
            "name": "Games",
            "description": "Description: The games to watch, as app ID or store URL. (Can be multiple, split using \",\") Empty = every game that appears in the \"Specials\" of the store.",
            "type": "TEXT"
        },
        {
            "id": "min_discount",
            "name": "Min. Discount (%)",
            "description": "Description: Only discounts of at least this percentage trigger this event.",
            "type": "NUMBER",
            "defaultValue": 1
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
            "name": "Sale Start",
            "description": "Type: Action\n\nDescription: Executes the following blocks when a sale starts or its discount changes.",
            "types": ["action"]
        },
        {
            "id": "action_end",
            "name": "Sale End",
            "description": "Type: Action\n\nDescription: Executes the following blocks when the sale of a watched game ends. (Only with games set in the options)",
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
            "id": "original_price",
            "name": "Original Price",
            "description": "Type: Text\n\nDescription: The price without discount.",
            "types": ["text", "undefined"]
        },
        {
            "id": "discount",
            "name": "Discount (%)",
            "description": "Type: Number\n\nDescription: The current discount in percent, 0 without a discount.",
            "types": ["number", "undefined"]
        },
        {
            "id": "end_date",
            "name": "Sale End Date",
            "description": "Type: Date\n\nDescription: The date when the sale ends. Steam only provides it for the \"Specials\" of the store.",
            "types": ["date", "undefined"]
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
            if (!id) console.warn(`Steam Sale Event: "${entry}" is not an app ID or store URL`);
            return id ? [id] : [];
        }))];
        if (ids.length === 0 && option("games")) return;
        const minDiscount = Math.min(Math.max(Number(option("min_discount")) || 1, 1), 100);

        const fire = (port, game, price, endDate) => {
            this.StoreOutputValue(game.name, "name", cache);
            this.StoreOutputValue(String(game.steam_appid), "app_id", cache);
            this.StoreOutputValue(`https://store.steampowered.com/app/${game.steam_appid}`, "url", cache);
            this.StoreOutputValue(game.header_image, "image", cache);
            this.StoreOutputValue(decode(game.short_description), "description", cache);
            this.StoreOutputValue(price.final_formatted, "price", cache);
            this.StoreOutputValue(price.initial_formatted || price.final_formatted, "original_price", cache);
            this.StoreOutputValue(price.discount_percent, "discount", cache);
            this.StoreOutputValue(endDate, "end_date", cache);
            this.RunNextBlock(port, cache);
        };

        // watched games: discount of the last check (0 = none or too low); the first check only remembers it
        const discounts = new Map();
        const checkGames = async (group) => {
            const data = await getJson(`https://store.steampowered.com/api/appdetails?appids=${group.join(",")}&filters=price_overview&cc=${country}&l=${language}`);
            if (!data) throw new Error("Steam request limit reached");
            for (const id of group) {
                // no price: free, not released yet or not available in this country
                const price = data[id]?.success ? data[id].data?.price_overview : undefined;
                if (!price) {
                    if (data[id]?.success && !discounts.has(id)) discounts.set(id, 0);
                    continue;
                }
                const discount = price.discount_percent >= minDiscount ? price.discount_percent : 0;
                const previous = discounts.get(id);
                if (previous !== undefined && previous !== discount) {
                    const game = await loadGame(id);
                    if (!game) continue;
                    discounts.set(id, discount);
                    fire(discount > 0 ? "action" : "action_end", game, price);
                } else discounts.set(id, discount);
            }
        };

        // the "Specials" of the store: { discount, seenAt } per game; the list rotates, so a game that
        // leaves and returns within a week with the same discount is still the same sale
        let known = null;
        const checkSpecials = async () => {
            const data = await getJson(`https://store.steampowered.com/api/featuredcategories?cc=${country}&l=${language}`);
            if (!Array.isArray(data?.specials?.items)) throw new Error("no specials received");
            const items = data.specials.items.filter((item) => item.type === 0 && item.discounted && item.discount_percent >= minDiscount);
            const isFirst = !known;
            known ??= new Map();
            const now = Date.now();
            for (const item of items) {
                const last = known.get(item.id);
                const isNew = !last || last.discount !== item.discount_percent || now - last.seenAt > 7 * 86_400_000;
                if (isNew && !isFirst) {
                    const game = await loadGame(item.id);
                    const price = game?.price_overview;
                    if (price?.discount_percent > 0) fire("action", game, price, item.discount_expiration ? new Date(item.discount_expiration * 1000) : undefined);
                }
                known.set(item.id, { discount: item.discount_percent, seenAt: now });
            }
        };
        const groups = Array.from({ length: Math.ceil(ids.length / 50) }, (_, index) => ids.slice(index * 50, index * 50 + 50));
        const checks = ids.length > 0 ? groups.map((group) => [group.join(", "), () => checkGames(group)]) : [["", checkSpecials]];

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
                    if (errors.get(key) !== error.message) console.warn(`Steam Sale Event${key ? ` (${key})` : ""}: ${error.message}`);
                    errors.set(key, error.message);
                }
            }
            isChecking = false;
        };

        // a restart of the workflows removes the listeners of the blocks: without its marker this timer ends
        const marker = `steam_sale_event_${Date.now()}_${Math.random()}`;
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
