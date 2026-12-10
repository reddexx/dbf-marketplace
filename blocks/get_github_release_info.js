module.exports = {
    name: "Get GitHub Release Info",

    description: "Gets the changelog, version and date of a GitHub release.",

    category: "GitHub",

    inputs: [
        {
            "id": "action",
            "name": "Action",
            "description": "Acceptable Types: Action\n\nDescription: Executes this block.",
            "types": ["action"]
        },
        {
            "id": "repo",
            "name": "Repository",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The repository as \"owner/name\" or URL. Replaces the option of the same name.",
            "types": ["text", "unspecified"]
        },
        {
            "id": "tag",
            "name": "Version",
            "description": "Acceptable Types: Text, Unspecified\n\nDescription: The version (tag) of the release. Replaces the option of the same name.",
            "types": ["text", "unspecified"]
        }
    ],

    options: [
        {
            "id": "repo",
            "name": "Repository",
            "description": "Description: The repository as \"owner/name\" or URL.",
            "type": "TEXT"
        },
        {
            "id": "tag",
            "name": "Version",
            "description": "Description: The version (tag) of the release, e.g. \"v1.2.0\". Empty = latest release.",
            "type": "TEXT"
        },
        {
            "id": "prereleases",
            "name": "Include Pre-Releases",
            "description": "Description: Whether the latest release may also be a pre-release.",
            "type": "CHECKBOX",
            "defaultValue": false
        },
        {
            "id": "token",
            "name": "GitHub Token",
            "description": "Description: Access token for private repositories and a higher request limit. (OPTIONAL)",
            "type": "TEXT"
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
            "id": "action_error",
            "name": "Action (Error)",
            "description": "Type: Action\n\nDescription: Executes the following blocks when the release could not be loaded.",
            "types": ["action"]
        },
        {
            "id": "changelog",
            "name": "Changelog",
            "description": "Type: Text\n\nDescription: The release notes (Markdown).",
            "types": ["text", "undefined"]
        },
        {
            "id": "version",
            "name": "Version",
            "description": "Type: Text\n\nDescription: The version (tag) of the release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "date",
            "name": "Release Date",
            "description": "Type: Date\n\nDescription: The date when the release was published.",
            "types": ["date", "undefined"]
        },
        {
            "id": "title",
            "name": "Title",
            "description": "Type: Text\n\nDescription: The title of the release.",
            "types": ["text", "undefined"]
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
            "id": "downloads",
            "name": "Download URLs",
            "description": "Type: List\n\nDescription: The download URLs of the attached files.",
            "types": ["list", "undefined"]
        },
        {
            "id": "download_count",
            "name": "Download Count",
            "description": "Type: Number\n\nDescription: How often the attached files were downloaded.",
            "types": ["number", "undefined"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Type: Text\n\nDescription: The error message when the release could not be loaded.",
            "types": ["text", "undefined"]
        }
    ],

    async code(cache) {
        const option = (id) => String(this.GetOptionValue(id, cache) ?? "").trim();
        const input = option("repo");
        const tag = option("tag");
        const token = option("token");
        const maxLength = option("max_length") !== "" && Number.isFinite(Number(option("max_length"))) ? Number(option("max_length")) : 4000;

        try {
            const match = input.match(/^(?:(?:https?:[/]{2})?(?:www\.)?github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
            if (!match) throw new Error(`"${input}" is not a repository (owner/name)`);
            const withPrereleases = option("prereleases") === "true";
            const path = tag && tag.toLowerCase() !== "latest"
                ? `tags/${tag.split("/").map(encodeURIComponent).join("/")}`
                : (withPrereleases ? "?per_page=10" : "latest");
            const response = await fetch(`https://api.github.com/repos/${match[1]}/${match[2]}/releases${path.startsWith("?") ? "" : "/"}${path}`, {
                headers: { "User-Agent": "DiscordBot", Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                signal: AbortSignal.timeout(20_000)
            });
            if (response.status === 401) throw new Error("The GitHub token is invalid");
            if (response.status === 429 || (response.status === 403 && response.headers.get("x-ratelimit-remaining") === "0")) throw new Error("GitHub request limit reached, a token raises it");
            if (!response.ok && response.status !== 404) throw new Error(`GitHub: HTTP ${response.status}`);
            const data = response.ok ? await response.json() : undefined;
            const release = Array.isArray(data)
                ? data.filter((entry) => !entry.draft).sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at))[0]
                : data;
            if (!release) throw new Error(`No release found for "${input}"${tag ? ` (${tag})` : ""}`);

            const changelog = String(release.body ?? "").replaceAll("\r\n", "\n").trim();
            const assets = release.assets ?? [];
            this.StoreOutputValue(maxLength > 0 && changelog.length > maxLength ? `${changelog.slice(0, Math.max(maxLength - 1, 0))}…` : changelog, "changelog", cache);
            this.StoreOutputValue(release.tag_name, "version", cache);
            this.StoreOutputValue(new Date(release.published_at ?? release.created_at), "date", cache);
            this.StoreOutputValue(release.name || release.tag_name, "title", cache);
            this.StoreOutputValue(release.html_url, "url", cache);
            this.StoreOutputValue(Boolean(release.prerelease), "is_prerelease", cache);
            this.StoreOutputValue(release.author?.login, "author", cache);
            this.StoreOutputValue(assets.map((asset) => asset.browser_download_url), "downloads", cache);
            this.StoreOutputValue(assets.reduce((sum, asset) => sum + asset.download_count, 0), "download_count", cache);
        } catch (error) {
            console.warn(`Get GitHub Release Info: ${error.message}`);
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("action_error", cache);
            return;
        }
        this.RunNextBlock("action", cache);
    }
}
