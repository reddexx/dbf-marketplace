<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/reddexx/dbf-marketplace/main/.github/assets/logo-dark.png">
    <img src="https://raw.githubusercontent.com/reddexx/dbf-marketplace/main/.github/assets/logo-light.png" alt="DiscordBot Flow" width="220">
  </picture>
</p>

# DBF Marketplace

Blocks and workflow templates for DBF, shared by the community.

Browse the catalog: https://reddexx.github.io/dbf-marketplace/

In DBF you'll find them here:

- **Blocks:** bot settings → Marketplace. Install them per bot.
- **Workflows:** New workflow → "From the marketplace". Any blocks a template needs get installed along with it.

## Submit a block or workflow

No Git needed. Just fill out one of the issue forms:

- [Submit a block](../../issues/new?template=block.yml)
- [Submit a workflow](../../issues/new?template=workflow.yml)

In DBF you can also right-click a workflow and choose "Submit to marketplace". It copies the workflow and opens the form for you.

Before submitting a workflow, take out tokens, webhook URLs and passwords. Submissions that contain secrets are rejected.

After you submit, a check runs automatically and posts the result on your issue. If something's wrong, edit the issue and it runs again.

Prefer Git? Open a pull request with your file in `blocks/` or `workflows/`. The same check runs there.

Formats: [blocks](docs/block-format.md), [workflows](docs/workflow-format.md).

## Approval

Nothing goes live until it's merged into `main`. Every submission gets read by a person before that, because blocks run with full access inside the bot. The automatic check only helps with that.

Once merged, the catalog updates within a minute or two. DBF picks up changes every 6 hours, or right away when you hit "Update" in the marketplace.

If a submission isn't accepted, the pull request is closed with a short reason.

## Your own fork

Fork the repo, turn on GitHub Pages (source: GitHub Actions) and you have your own marketplace.
In DBF, add it under bot settings → Marketplace → Repositories. A bot can use several repositories, and the default one can be turned off.

## Repo layout

| Path | Contents |
|---|---|
| `blocks/` | Approved blocks, one `.js` file each. `dbb__*` files are hidden copies for imported DBB bots. |
| `workflows/` | Approved workflow templates (`.json`). |
| `data/` | DBF's built-in block names and bundled modules. |
| `scripts/` | The check (`check-blocks.mjs`) and the catalog build (`build-index.mjs`). |
| `site/` | The catalog page. |

The published `index.json` lists every file with a SHA-256 hash. DBF only uses a file if the hash matches.

## Run it locally

Needs Node.js 24.

```
node scripts/check-blocks.mjs
node scripts/build-index.mjs
```

The result ends up in `dist/`.
