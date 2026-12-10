module.exports = {
    name: "Get GitHub Project Info",

    description: "Gets the information of a GitHub repository: stars, issues, members, latest release and more.",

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
            "id": "token",
            "name": "GitHub Token",
            "description": "Description: Access token for private repositories and a higher request limit. (OPTIONAL)",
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
            "id": "action_error",
            "name": "Action (Error)",
            "description": "Type: Action\n\nDescription: Executes the following blocks when the repository could not be loaded.",
            "types": ["action"]
        },
        {
            "id": "name",
            "name": "Name",
            "description": "Type: Text\n\nDescription: The repository as \"owner/name\".",
            "types": ["text", "undefined"]
        },
        {
            "id": "description",
            "name": "Description",
            "description": "Type: Text\n\nDescription: The description of the repository.",
            "types": ["text", "undefined"]
        },
        {
            "id": "url",
            "name": "URL",
            "description": "Type: Text\n\nDescription: The URL of the repository.",
            "types": ["text", "undefined"]
        },
        {
            "id": "stars",
            "name": "Stars",
            "description": "Type: Number\n\nDescription: The number of stars.",
            "types": ["number", "undefined"]
        },
        {
            "id": "forks",
            "name": "Forks",
            "description": "Type: Number\n\nDescription: The number of forks.",
            "types": ["number", "undefined"]
        },
        {
            "id": "open_issues",
            "name": "Open Issues",
            "description": "Type: Number\n\nDescription: The number of open issues (without pull requests).",
            "types": ["number", "undefined"]
        },
        {
            "id": "closed_issues",
            "name": "Closed Issues",
            "description": "Type: Number\n\nDescription: The number of closed issues (without pull requests).",
            "types": ["number", "undefined"]
        },
        {
            "id": "issues",
            "name": "Issues (Total)",
            "description": "Type: Number\n\nDescription: The number of all issues (without pull requests).",
            "types": ["number", "undefined"]
        },
        {
            "id": "members_count",
            "name": "Members Count",
            "description": "Type: Number\n\nDescription: The number of members (contributors) of the project.",
            "types": ["number", "undefined"]
        },
        {
            "id": "members",
            "name": "Members",
            "description": "Type: List\n\nDescription: The names of the members (contributors) with the most commits, at most 100.",
            "types": ["list", "undefined"]
        },
        {
            "id": "latest_release",
            "name": "Latest Release",
            "description": "Type: Text\n\nDescription: The version (tag) of the latest release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "latest_release_url",
            "name": "Latest Release URL",
            "description": "Type: Text\n\nDescription: The URL of the latest release.",
            "types": ["text", "undefined"]
        },
        {
            "id": "latest_release_date",
            "name": "Latest Release Date",
            "description": "Type: Date\n\nDescription: The date of the latest release.",
            "types": ["date", "undefined"]
        },
        {
            "id": "language",
            "name": "Language",
            "description": "Type: Text\n\nDescription: The main programming language.",
            "types": ["text", "undefined"]
        },
        {
            "id": "license",
            "name": "License",
            "description": "Type: Text\n\nDescription: The license of the project.",
            "types": ["text", "undefined"]
        },
        {
            "id": "topics",
            "name": "Topics",
            "description": "Type: List\n\nDescription: The topics of the repository.",
            "types": ["list", "undefined"]
        },
        {
            "id": "created",
            "name": "Created",
            "description": "Type: Date\n\nDescription: The date when the repository was created.",
            "types": ["date", "undefined"]
        },
        {
            "id": "updated",
            "name": "Last Push",
            "description": "Type: Date\n\nDescription: The date of the last push.",
            "types": ["date", "undefined"]
        },
        {
            "id": "image",
            "name": "Owner Avatar URL",
            "description": "Type: Text\n\nDescription: The avatar URL of the repository owner.",
            "types": ["text", "undefined"]
        },
        {
            "id": "error",
            "name": "Error",
            "description": "Type: Text\n\nDescription: The error message when the repository could not be loaded.",
            "types": ["text", "undefined"]
        }
    ],

    async code(cache) {
        const input = String(this.GetOptionValue("repo", cache) ?? "").trim();
        const token = String(this.GetOptionValue("token", cache) ?? "").trim();

        const api = async (path, isOptional = false) => {
            const response = await fetch(`https://api.github.com/${path}`, {
                headers: { "User-Agent": "DiscordBot", Accept: "application/vnd.github+json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
                signal: AbortSignal.timeout(20_000)
            });
            if (response.status === 204) return { data: [], pages: 1 };
            if (response.ok) {
                const lastPage = response.headers.get("link")?.split(",").find((link) => link.includes('rel="last"'));
                return { data: await response.json(), pages: Number(lastPage?.match(/[?&]page=(\d+)/)?.[1] ?? 1) };
            }
            if (response.status === 404 && isOptional) return undefined;
            if (response.status === 404) throw new Error(`Repository "${input}" not found or no access`);
            if (response.status === 401) throw new Error("The GitHub token is invalid");
            if (response.status === 429 || response.headers.get("x-ratelimit-remaining") === "0") throw new Error("GitHub request limit reached, a token raises it");
            throw new Error(`GitHub: HTTP ${response.status}`);
        };
        // a missing detail leaves its output empty, the block still continues
        const detail = (name, promise) => promise.catch((error) => {
            console.warn(`Get GitHub Project Info (${name}): ${error.message}`);
            return undefined;
        });

        try {
            const match = input.match(/^(?:(?:https?:[/]{2})?(?:www\.)?github\.com\/)?([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#].*)?$/i);
            if (!match) throw new Error(`"${input}" is not a repository (owner/name)`);
            const { data: repo } = await api(`repos/${match[1]}/${match[2]}`);
            const path = `repos/${repo.full_name}`;
            const countIssues = async (state) => (await api(`search/issues?per_page=1&q=${encodeURIComponent(`repo:${repo.full_name} is:issue state:${state}`)}`)).data.total_count;
            const loadMembers = async () => {
                const first = await api(`${path}/contributors?per_page=100`);
                const last = first.pages > 1 ? await api(`${path}/contributors?per_page=100&page=${first.pages}`) : first;
                return { names: first.data.map((member) => member.login), count: (first.pages - 1) * 100 + last.data.length };
            };

            const [release, members, openIssues, closedIssues] = await Promise.all([
                detail("release", api(`${path}/releases/latest`, true)),
                detail("members", loadMembers()),
                detail("open issues", countIssues("open")),
                detail("closed issues", countIssues("closed"))
            ]);

            this.StoreOutputValue(repo.full_name, "name", cache);
            this.StoreOutputValue(repo.description ?? "", "description", cache);
            this.StoreOutputValue(repo.html_url, "url", cache);
            this.StoreOutputValue(repo.stargazers_count, "stars", cache);
            this.StoreOutputValue(repo.forks_count, "forks", cache);
            this.StoreOutputValue(openIssues, "open_issues", cache);
            this.StoreOutputValue(closedIssues, "closed_issues", cache);
            this.StoreOutputValue(openIssues === undefined || closedIssues === undefined ? undefined : openIssues + closedIssues, "issues", cache);
            this.StoreOutputValue(members?.count, "members_count", cache);
            this.StoreOutputValue(members?.names, "members", cache);
            this.StoreOutputValue(release?.data.tag_name, "latest_release", cache);
            this.StoreOutputValue(release?.data.html_url, "latest_release_url", cache);
            this.StoreOutputValue(release ? new Date(release.data.published_at) : undefined, "latest_release_date", cache);
            this.StoreOutputValue(repo.language ?? undefined, "language", cache);
            this.StoreOutputValue(repo.license?.name, "license", cache);
            this.StoreOutputValue(repo.topics ?? [], "topics", cache);
            this.StoreOutputValue(new Date(repo.created_at), "created", cache);
            this.StoreOutputValue(new Date(repo.pushed_at), "updated", cache);
            this.StoreOutputValue(repo.owner?.avatar_url, "image", cache);
        } catch (error) {
            console.warn(`Get GitHub Project Info: ${error.message}`);
            this.StoreOutputValue(error.message, "error", cache);
            this.RunNextBlock("action_error", cache);
            return;
        }
        this.RunNextBlock("action", cache);
    }
}
