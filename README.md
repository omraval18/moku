# Moku

Moku fixes SonarQube issues on GitHub repos overnight and leaves checked PRs for the morning. You work from an inbox of tasks. Each task is a conversation about one project.

## Status

The workspace UI, its API and the night engine work. The engine has done one full job in a rehearsal with stand-ins for GitHub and SonarQube, but no real night yet. Chat has no tools, so it cannot read a repo or change code. The seeded projects and tasks are sample data.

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

## Run a night

1. Install the [Tirion CLI](https://www.tirioncode.com) and `gh`.
2. Open Plans in the sidebar and connect ChatGPT, Claude or both.
3. Set the night engine variables from `.env.example`.
4. Run `pnpm night`, or install [deploy/moku.service](deploy/moku.service) to have it restart by itself.

Scout reads the issue, Fixer changes the code, Judge runs the checks, Reviewer reads the diff and Clerk opens the PR. Omega runs the steps and saves after each one, so a killed night continues where it stopped. Moku never merges.

## Scripts

| Command | What it does |
| --- | --- |
| `pnpm dev` | Start the dev server |
| `pnpm build`, `pnpm start` | Build and run for production |
| `pnpm night` | Run the night engine |
| `pnpm night:report` | Write `state/report.html`, the morning report. Set `TZ` for your time zone. |
| `pnpm test` | Run the tests |
| `pnpm typecheck`, `pnpm lint` | Check types and style |
| `pnpm format` | Fix style |
| `pnpm seed` | Write sample data. Add `--force` to replace existing data. |

## Structure

Code lives in modules (`projects`, `tasks`, `conversation`), each with a contract, a server side and a UI. [docs/architecture.md](docs/architecture.md) has the rules and the API table. Data is stored as JSON files, so run one server process per data folder.

## AI tools used

- Claude: the spec, logo, avatars and landing page.
- Claude Code: the code in this repo.
