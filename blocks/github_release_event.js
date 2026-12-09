module.exports = {
    name: "GitHub Release [Event]",

    description: "Triggers when a GitHub repository publishes a new release.",

    auto_execute: true,

    category: "GitHub",

    inputs: [],

    options: [
        {
            "id": "repos",
            "name": "Repositories",
            "description": "Description: The repositories to watch, as \"owner/name\" or URL. (Can be multiple, split using \",\")",
            "type": "TEXT"
        },
        {
            "id": "release_type",
            "name": "Release Type",
            "description": "Description: Which releases trigger this event.",
            "type": "SELECT",
            "options": {
                "all": "All Releases",
                "stable": "Stable Releases Only",
                "prerelease": "Pre-Releases Only"
            }
        },
        {
            "id": "token",
            "name": "GitHub Token",
            "description": "Description: Access token for private repositories and a higher request limit. (OPTIONAL)",
            "type": "TEXT"
        },
        {
            "id": "interval",
            "name": "Check Interval (Minutes)",
            "description": "Description: How often to check for new releases. At least 1 minute.",
            "type": "NUMBER",
            "defaultValue": 5
        },
        {
            "id": "max_length",
            "name": "Max. Changelog Length",
            "description": "Description: Longer changelogs are cut off (an embed description allows 4096 characters). 0 = unlimited.",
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
            "id": "repo",
            "name": "Repository",
            "description": "Type: Text\n\nDescription: The repository as \"owner/name\".",
            "types": ["text", "undefined"]
        },
        {
            "id": "version",
            "name": "Version",
            "description": "Type: Text\n\nDescription: The version (tag) of the release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "title",
            "name": "Title",
            "description": "Type: Text\n\nDescription: The title of the release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "changelog",
            "name": "Changelog",
            "description": "Type: Text\n\nDescription: The release notes (Markdown).",
            "types": ["text", "undefined"]
        },
        {
            "id": "date",
            "name": "Release Date",
            "description": "Type: Date\n\nDescription: The date when the release was published.",
            "types": ["date", "undefined"]
        },
        {
            "id": "url",
            "name": "Release URL",
            "description": "Type: Text\n\nDescription: The URL of the release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "is_prerelease",
            "name": "Is Pre-Release?",
            "description": "Type: Boolean\n\nDescription: Whether the release is a pre-release.",
            "types": ["boolean", "undefined"]
        },
        {
            "id": "author",
            "name": "Author",
            "description": "Type: Text\n\nDescription: The GitHub user who published the release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "image",
            "name": "Owner Avatar URL",
            "description": "Type: Text\n\nDescription: The avatar URL of the repository owner.",
            "types": ["text", "undefined"]
        },
        {
            "id": "downloads",
            "name": "Download URLs",
            "description": "Type: List\n\nDescription: The download URLs of the attached files.",
            "types": ["list", "undefined"]
        }
    ],

    async code(cache) {
        const option = (id) => String(this.GetOptionValue(id, cache) ?? "").trim();
        const number = (id, fallback) => {
            const value = Number(option(id));
            return option(id) !== "" && Number.isFinite(value) ? value : fallback;
        };
        const token = option("token");
        const releaseType = option("release_type");
        const maxLength = number("max_length", 4000);
        const minutes = Math.min(Math.max(number("interval", 5), 1), 1440);
        const startedAt = Date.now();

        const repos = [];
        option("repos").split(/[,\n]/).map((entry) => entry.trim()).filter(Boolean).forEach((entry) => {
            const match = entry.match(/^(?:(?:https?:[/]{2})?(?:www\.)?github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
            if (!match) console.warn(`GitHub Release Event: "${entry}" is not a repository (owner/name)`);
            else if (!repos.some((repo) => repo.name.toLowerCase() === `${match[1]}/${match[2]}`.toLowerCase())) {
                repos.push({ name: `${match[1]}/${match[2]}`, owner: match[1], fired: new Set(), entries: null, etag: "", error: "" });
            }
        });
        if (repos.length === 0) return console.warn("GitHub Release Event: no repository to watch");

        const api = async (path, headers = {}) => {
            const response = await fetch(`https://api.github.com/repos/${path}`, {
                headers: { "User-Agent": "DiscordBot", Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
                signal: AbortSignal.timeout(20_000)
            });
            if (response.ok || response.status === 304 || response.status === 404) return response;
            if (response.status === 401) throw new Error("the GitHub token is invalid");
            if (response.status === 429 || response.headers.get("x-ratelimit-remaining") === "0") throw new Error("GitHub request limit reached, a token raises it");
            throw new Error(`HTTP ${response.status}`);
        };

        // only releases published while the bot runs; a pre-release that becomes stable later still counts
        const fire = (repo, release) => {
            if (release.draft || repo.fired.has(release.id) || !(Date.parse(release.published_at) >= startedAt)) return;
            if (releaseType === "stable" && release.prerelease) return;
            if (releaseType === "prerelease" && !release.prerelease) return;
            repo.fired.add(release.id);
            const changelog = String(release.body ?? "").replace(/\r\n/g, "\n").trim();
            this.StoreOutputValue(repo.name, "repo", cache);
            this.StoreOutputValue(release.tag_name, "version", cache);
            this.StoreOutputValue(release.name || release.tag_name, "title", cache);
            this.StoreOutputValue(maxLength > 0 && changelog.length > maxLength ? `${changelog.slice(0, Math.max(maxLength - 1, 0))}…` : changelog, "changelog", cache);
            this.StoreOutputValue(new Date(release.published_at), "date", cache);
            this.StoreOutputValue(release.html_url, "url", cache);
            this.StoreOutputValue(Boolean(release.prerelease), "is_prerelease", cache);
            this.StoreOutputValue(release.author?.login, "author", cache);
            this.StoreOutputValue(`https://github.com/${repo.owner}.png`, "image", cache);
            this.StoreOutputValue((release.assets ?? []).map((asset) => asset.browser_download_url), "downloads", cache);
            this.RunNextBlock("action", cache);
        };

        // with a token: the release list of the API
        const checkApi = async (repo) => {
            const response = await api(`${repo.name}/releases?per_page=30`, repo.etag ? { "If-None-Match": repo.etag } : {});
            if (response.status === 304) return;
            if (response.status === 404) throw new Error("repository not found or no access");
            const releases = await response.json();
            repo.etag = response.headers.get("etag") ?? "";
            releases.sort((a, b) => Date.parse(a.published_at) - Date.parse(b.published_at)).forEach((release) => fire(repo, release));
        };

        // without a token the API only allows 60 requests per hour: the feed has no such limit,
        // the API is only asked about new or changed entries
        const checkFeed = async (repo) => {
            const response = await fetch(`https://github.com/${repo.name}/releases.atom`, { headers: { "User-Agent": "DiscordBot" }, signal: AbortSignal.timeout(20_000) });
            if (response.status === 404) throw new Error("repository not found (private repositories need a token)");
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            const decode = (text) => text.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
            const entries = [...(await response.text()).matchAll(/<entry>([\s\S]*?)<\/entry>/g)].flatMap(([, entry]) => {
                const tag = entry.match(/<id>[^<]*?Repository\/\d+\/([^<]+)<\/id>/)?.[1];
                return tag ? [{ tag: decode(tag), entry, updated: Date.parse(entry.match(/<updated>([^<]+)</)?.[1]) }] : [];
            });
            const known = repo.entries ?? new Map();
            for (const { tag, entry, updated } of entries.reverse()) {
                if (known.get(tag) === entry) continue;
                // the first check only remembers the releases from before the start
                if (repo.entries || updated >= startedAt) {
                    const release = await api(`${repo.name}/releases/tags/${tag.split("/").map(encodeURIComponent).join("/")}`);
                    // 404: only a tag so far; its entry changes when the release follows
                    if (release.status !== 404) fire(repo, await release.json());
                }
                known.set(tag, entry);
            }
            repo.entries = known;
        };

        let isChecking = false;
        const checkAll = async () => {
            if (isChecking) return;
            isChecking = true;
            for (const repo of repos) {
                try {
                    await (token ? checkApi(repo) : checkFeed(repo));
                    repo.error = "";
                } catch (error) {
                    // the same problem is only reported once
                    if (repo.error !== error.message) console.warn(`GitHub Release Event (${repo.name}): ${error.message}`);
                    repo.error = error.message;
                }
            }
            isChecking = false;
        };

        // a restart of the workflows removes the listeners of the blocks: without its marker this timer ends
        const marker = `github_release_event_${startedAt}_${Math.random()}`;
        this.events.on(marker, () => {});
        const timer = setInterval(() => {
            if (this.events.listenerCount(marker) === 0) return clearInterval(timer);
            checkAll();
        }, minutes * 60_000);
        timer.unref();
        checkAll();
    }
}
