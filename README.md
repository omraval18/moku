# Moku

Moku fixes SonarQube issues on GitHub repos overnight and leaves checked PRs for the morning. You work from an inbox of tasks. Each task is a conversation about one project.

## Status

The workspace UI and its API work now. The night engine, which reads SonarQube, writes fixes and opens PRs, is not built yet. Chat has no tools, so it cannot read a repo or change code. The seeded projects and tasks are sample data.

There is no sign-in yet. Run Moku locally, not on a public URL.

## Setup

You need Node 24 or later and pnpm.

```bash
pnpm install
cp .env.example .env.local   # add AI_GATEWAY_API_KEY to use chat
pnpm seed                    # optional sample data
pnpm dev                     # http://localhost:3000
```

Everything except sending a message works without a key.

| Variable | Needed | Purpose |
| --- | --- | --- |
| `AI_GATEWAY_API_KEY` | For chat | Vercel AI Gateway key. `VERCEL_OIDC_TOKEN` also works. |
| `MOKU_MODEL` | No | Gateway model id. Default: `anthropic/claude-opus-5.6`. |
| `MOKU_DATA_DIR` | No | Data folder. Default: `.data`. |

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build`, `pnpm start` | Build and run for production |
| `pnpm test` | Run the tests |
| `pnpm typecheck`, `pnpm lint` | Check types and style |
| `pnpm format` | Fix style |
| `pnpm seed` | Write sample data. Add `--force` to replace existing data. |

## Structure

Code lives in modules (`projects`, `tasks`, `conversation`), each with a contract, a server side and a UI. [docs/architecture.md](docs/architecture.md) has the rules and the API table. Data is stored as JSON files, so run one server process per data folder.

## AI tools used

- Claude: the spec, logo, avatars and landing page.
- Claude Code: the code in this repo.
