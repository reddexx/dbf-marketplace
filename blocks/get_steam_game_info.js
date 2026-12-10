module.exports = {
    name: "Get Steam Game Info",

    description: "Gets the information of a Steam game: price, discount, release date, players and more.",

    category: "Steam",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "game",
            "name": "Game",
            "description": "Acceptable Types: Text, Number, Unspecified\n\nDescription: App ID, store URL or name of the game. Replaces the option of the same name.",
            "types": ["text", "number", "unspecified"]
        }
    ],

    options: [
        {
            "id": "game",
            "name": "Game",
            "description": "Description: App ID, store URL or name of the game.",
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
            "id": "action_error",
            "name": "Action (Error)",
            "description": "Type: Action\n\nDescription: Executes the following blocks when the game could not be found or loaded.",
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
            "id": "is_free",
            "name": "Is Free?",
            "description": "Type: Boolean\n\nDescription: Whether the game is free to play.",
            "types": ["boolean", "undefined"]
        },
        {
            "id": "release_date",
            "name": "Release Date",
            "description": "Type: Text\n\nDescription: The release date as shown in the store.",
            "types": ["text", "undefined"]
        },
        {
            "id": "is_released",
            "name": "Is Released?",
            "description": "Type: Boolean\n\nDescription: Whether the game is already released.",
            "types": ["boolean", "undefined"]
        },
        {
            "id": "players",
            "name": "Current Players",
            "description": "Type: Number\n\nDescription: The number of players currently in the game.",
            "types": ["number", "undefined"]
        },
        {
            "id": "recommendations",
            "name": "Recommendations",
            "description": "Type: Number\n\nDescription: The number of user recommendations.",
            "types": ["number", "undefined"]
        },
        {
            "id": "metacritic",
            "name": "Metacritic Score",
            "description": "Type: Number\n\nDescription: The Metacritic score.",
            "types": ["number", "undefined"]
        },
        {
            "id": "achievements",
            "name": "Achievements Count",
            "description": "Type: Number\n\nDescription: The number of achievements.",
            "types": ["number", "undefined"]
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
        },
        {
            "id": "platforms",
            "name": "Platforms",
            "description": "Type: List\n\nDescription: The supported platforms (Windows, macOS, Linux).",
            "types": ["list", "undefined"]
        },
        {
            "id": "screenshots",
            "name": "Screenshots",
            "description": "Type: List\n\nDescription: The URLs of the screenshots.",
            "types": ["list", "undefined"]
        },
        {
            "id": "website",
            "name": "Website",
            "description": "Type: Text\n\nDescription: The website of the game.",
            "types": ["text", "undefined"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Type: Text\n\nDescription: The error message when the game could not be loaded.",
            "types": ["text", "undefined"]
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
        const decode = (text) => String(text ?? "").replace(/<[^<>]*>/g, "").replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&quot;", '"').replace(/&#0?39;/g, "'").replaceAll("&nbsp;", " ").replaceAll("&amp;", "&").trim();
        const loadGame = async (id) => {
            const data = await getJson(`https://store.steampowered.com/api/appdetails?appids=${id}&cc=${country}&l=${language}`);
            // Steam answers with "null" instead of an error when there are too many requests
            if (!data) throw new Error("Steam request limit reached");
            return data[id]?.success ? data[id].data : undefined;
        };

        try {
            const input = option("game");
            if (!input) throw new Error("No game given");
            let id = input.match(/^\d+$/)?.[0] ?? input.match(/\/app\/(\d+)/)?.[1];
            if (!id) {
                const found = (await getJson(`https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(input)}&cc=${country}&l=${language}`)).items?.filter((item) => item.type === "app") ?? [];
                id = (found.find((item) => item.name.toLowerCase() === input.toLowerCase()) ?? found[0])?.id;
            }
            const game = id ? await loadGame(id) : undefined;
            if (!game) throw new Error(`Game "${input}" not found or not available in "${country}"`);
            // Steam has no player count for unreleased games
            const players = await getJson(`https://api.steampowered.com/ISteamUserStats/GetNumberOfCurrentPlayers/v1/?appid=${game.steam_appid}`).catch(() => undefined);
            const price = game.price_overview;
            const freePrice = game.is_free ? (language === "german" ? "Kostenlos" : "Free") : undefined;

            this.StoreOutputValue(game.name, "name", cache);
            this.StoreOutputValue(String(game.steam_appid), "app_id", cache);
            this.StoreOutputValue(`https://store.steampowered.com/app/${game.steam_appid}`, "url", cache);
            this.StoreOutputValue(game.header_image, "image", cache);
            this.StoreOutputValue(decode(game.short_description), "description", cache);
            this.StoreOutputValue(price?.final_formatted ?? freePrice, "price", cache);
            this.StoreOutputValue(price ? price.initial_formatted || price.final_formatted : freePrice, "original_price", cache);
            this.StoreOutputValue(price?.discount_percent ?? 0, "discount", cache);
            this.StoreOutputValue(Boolean(game.is_free), "is_free", cache);
            this.StoreOutputValue(game.release_date?.date || undefined, "release_date", cache);
            this.StoreOutputValue(game.release_date?.coming_soon === false, "is_released", cache);
            this.StoreOutputValue(players?.response?.player_count, "players", cache);
            this.StoreOutputValue(game.recommendations?.total, "recommendations", cache);
            this.StoreOutputValue(game.metacritic?.score, "metacritic", cache);
            this.StoreOutputValue(game.achievements?.total ?? 0, "achievements", cache);
            this.StoreOutputValue(game.developers ?? [], "developers", cache);
            this.StoreOutputValue(game.publishers ?? [], "publishers", cache);
            this.StoreOutputValue((game.genres ?? []).map((genre) => genre.description), "genres", cache);
            this.StoreOutputValue([["windows", "Windows"], ["mac", "macOS"], ["linux", "Linux"]].filter(([key]) => game.platforms?.[key]).map(([, name]) => name), "platforms", cache);
            this.StoreOutputValue((game.screenshots ?? []).map((screenshot) => screenshot.path_full), "screenshots", cache);
            this.StoreOutputValue(game.website ?? undefined, "website", cache);
        } catch (error) {
            console.warn(`Get Steam Game Info: ${error.message}`);
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("action_error", cache);
            return;
        }
        this.RunNextBlock("action", cache);
    }
}
