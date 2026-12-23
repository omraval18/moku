# Moku

Moku fixes SonarQube issues on GitHub repos overnight and leaves checked PRs for the morning. You work from an inbox of tasks. Each task is a conversation about one project.

## Demo

[![Watch the full walkthrough of Moku](docs/walkthrough.jpg)](https://youtu.be/2CiHRXiNzls)

[Watch the full walkthrough](https://youtu.be/2CiHRXiNzls) (4:32): setup, a task from question to pull request, reviews, your own agents and skills, and a night that is killed and goes on.

## Status

The workspace UI, its API and the night engine work. In its [first real run](runs/README.md) it took 7 jobs on a test repo, left 5 pull requests ready and 2 for a person, and went on from its checkpoint after it was killed. In a conversation the main agent stays free to talk and hands work to subagents, which run in the background in threads of their own. They read the project's code, change it and run its checks in a copy of their own. You see every step and diff, and open the pull request with a button. You can also pick SonarQube issues from a list and hand them to the crew. The seeded projects and tasks are sample data.

The bell tells you when an agent has replied, a pull request is ready or a job needs you, and each notification opens the place to act.

## Setup

You need Node 24 or later and pnpm.

You need PostgreSQL for the accounts and notifications. On a Mac: `brew install postgresql@17 && brew services start postgresql@17`.

```bash
pnpm install
createdb moku
cp .env.example .env.local   # then set BETTER_AUTH_SECRET
pnpm db:migrate              # creates the tables
pnpm seed                    # optional sample data
pnpm dev                     # http://localhost:3000
```

The first visit asks you to create an account. Everyone with an account shares the same projects and connected plans.

Your agents run on your own ChatGPT plan. Install the [Tirion CLI](https://www.tirioncode.com), then open Plans in the sidebar and connect it. Moku needs no API key.

To try other models in conversations, you can also connect a Cursor account. Install [Grok Build](https://docs.grok.com/build/overview) (`grok`) first. A SuperGrok plan works once it is linked to a Cursor account. Nights always use ChatGPT.

| Variable | Needed | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | The PostgreSQL database of the accounts and notifications. |
| `BETTER_AUTH_SECRET` | Yes | Signs the session cookies. Make one with `openssl rand -base64 32`. |
| `BETTER_AUTH_URL` | Yes | The address you open Moku at. Moku refuses a login from any other address. |
| `MOKU_INVITE_CODE` | On a server | Asked for on the sign-up screen. A production build takes no new accounts without it. |
| `MOKU_DATA_DIR` | No | Data folder. Default: `.data`. |
| `MOKU_WORK_DIR` | No | Copies of your projects' code. Default: `~/.moku`. Keep it outside Moku's folder. |
| `MOKU_SONAR_TOKEN` | No | Your own SonarQube Cloud token, for your team or a demo. Sonar's terms do not let you share an account with the public. |
| `MOKU_SONAR_ORGANIZATION` | No | The key of its organization, when it has more than one. |
| `MOKU_GROK_HOME` | No | The Cursor sign-in. Default: `.data/grok`. |

## Connect GitHub

Open Settings and press Connect. GitHub asks you to create your own Moku app, then to choose its repos. After that you can pick repos from a list, see their pull requests, write issues, and run a night without a token.

## Connect SonarQube

Open Settings, press Connect next to SonarQube Cloud and paste a token. That is the only step: Moku creates a SonarQube project for each repo and scans it when you add the project, when its code changes and before a pull request is marked ready. This sends the code to SonarQube Cloud. The Free plan covers public repos without a limit and 50,000 lines of private code.

For your own team or a demo you can set `MOKU_SONAR_TOKEN` instead. A connected account is used by everyone on that Moku.

## Run a night

1. Install the [Tirion CLI](https://www.tirioncode.com) and `gh`.
2. Connect ChatGPT under Plans, and GitHub and SonarQube under Settings.
3. Check the project's crew: it needs an implementer, and a reviewer or security agent.
4. Set `MOKU_REPO` to the repo. `.env.example` lists the optional settings.
5. Run `pnpm night`. On a server, follow [docs/deploy.md](docs/deploy.md).

The main agent reads the issue, the implementer changes the code, Judge runs the checks, every reviewer and security agent reads the diff, and Clerk opens the PR. Judge and Clerk are plain code, so no agent can skip a check. Omega runs the steps and saves after each one, so a killed night continues where it stopped. Moku never merges.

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
