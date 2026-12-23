# Architecture

Moku is a set of modules. A module owns one domain and hides how it works.

```
src/
  app/                 routes only: compose modules, hold no logic
    api/v1/            thin HTTP adapters over module services
  modules/<name>/
    contract.ts        zod schemas and types, safe on client and server
    server/            services and storage (`server-only`), entry `server/index.ts`
    client/            API calls and hooks, entry `client/index.ts`
    ui/                components, entry `ui/index.ts`
  shared/              code with no domain knowledge
  components/          installed BoardUI and shadcn source, not hand-written
```

## Rules

- Import another module only through `contract`, `server`, `client` or `ui`. Never reach into its files.
- `contract.ts` imports no other layer. `ui` never imports `server`.
- Routes parse input with the contract, call one service function, and return `{ data }` or `{ error }`.
- One component or one job per file. Split a file before it passes about 150 lines.
- Build UI from shadcn primitives (`components/ui`). BoardUI supplies the tokens, type scale and motion, and a component only where shadcn has none. This overrides the BoardUI-first rule in `AGENTS.md`.

## API v1

| Method | Path | Result |
| --- | --- | --- |
| GET | `/api/v1/auth` | `AuthState` |
| GET, POST | `/api/v1/auth/*` | [Better Auth](https://www.better-auth.com/docs): `sign-up/email`, `sign-in/email`, `sign-out`. Its answers keep its own shape, without `{ data }` |
| GET, POST | `/api/v1/projects` | `Project[]`, `Project` |
| GET, POST | `/api/v1/projects/:projectId/code` | `ProjectCode`: the state of its copy, POST gets the newest code |
| GET, POST | `/api/v1/projects/:projectId/scan` | `ProjectScan`: what SonarQube found, POST scans again |
| GET, PUT, PATCH, DELETE | `/api/v1/sonar` | `SonarConnection`: PUT takes a token, PATCH picks the organization, 204 disconnects |
| GET, POST | `/api/v1/tasks` (`?projectId=`) | `Task[]` newest first, `Task` |
| GET, PATCH, DELETE | `/api/v1/tasks/:taskId` | `Task`, `Task`, 204 |
| GET, POST | `/api/v1/tasks/:taskId/messages` | `MokuMessage[]`, AI SDK UI message stream (`model` in the body, from `/models`) |
| GET, DELETE | `/api/v1/tasks/:taskId/reply` | the running reply from its start or 204, 204 stops it |
| GET | `/api/v1/accounts` | `Account[]` |
| POST, DELETE | `/api/v1/accounts/:provider/login` | `DeviceLogin` (`chatgpt` or `cursor`), 204 cancels |
| DELETE | `/api/v1/accounts/:provider` | 204, signs out |
| GET | `/api/v1/models` | `PlanModel[]` of the connected plans |
| GET, PUT | `/api/v1/projects/:projectId/crew` | `Crew`: main agent, subagents, project instructions |
| GET | `/api/v1/projects/:projectId/pulls` | `Pull[]`, the open pull requests |
| POST | `/api/v1/projects/:projectId/issues` | the new `Issue` on GitHub |
| GET, DELETE | `/api/v1/github` | `GitHubConnection`, 204 disconnects |
| POST | `/api/v1/github/app` | `AppForm`, which the browser posts to GitHub |
| GET | `/api/v1/github/callback` | where GitHub sends the user back, a redirect |
| GET | `/api/v1/github/repos` | `Repo[]` the app may open |
| GET, POST | `/api/v1/agents`, `/api/v1/skills` | `Agent[]` or `Skill[]`, the new one |
| PUT, DELETE | `/api/v1/agents/:agentId`, `/api/v1/skills/:skillId` | the changed one, 204 |
| GET, PATCH, DELETE | `/api/v1/notifications` (`?filter=`, `?cursor=`) | `NotificationPage` newest first, 204 marks read (`keys` or `until`), 204 removes (`keys`) |
| GET | `/api/v1/notifications/stream` | server-sent `NotificationEvent`s |
| GET | `/api/v1/skill-library?q=`, `/api/v1/skill-library/preview?id=` | `LibraryResult[]`, `LibraryPreview` from skills.sh |
| POST | `/api/v1/skill-library/add` | the new `Skill`, if it still matches the previewed `hash` |

Requests other than GET are refused when they come from another website.

A breaking change goes to `/api/v2`. Version 1 keeps its shape.

## Crew

A project has one main agent and the subagents it may use. In a conversation the main agent answers, or replies with a JSON handoff. Moku then runs those subagents side by side and gives their reports back to it. `@Name` asks one agent directly. At night the main agent plans, the first implementer writes, and every reviewer and security agent must approve.

## Project code

Moku keeps a read-only copy of the newest commit of each project in `~/.moku/code`, or in `MOKU_WORK_DIR`. It is made when a project is added and checked again, at most once a minute, before a reply. The folder is outside Moku's own on purpose: an agent that works in it cannot reach `.env.local` or `.data`. Links, agent settings and hooks in the repo are left out. Agents may read and search there, and nothing else. A project without a copy says why in Project setup, and agents say the same.

## Skills

A short skill is part of its agent's prompt. A long one, or one with linked files, is a folder in `.agents/skills/moku-*` that the agent opens from there. In a conversation that is in the project's copy, or in an empty folder when there is none, and each agent is told about its own skills only. At night the folder is in the worktree, rewritten before every run and hidden from git, and reviewers who run side by side see each other's.

Skills from skills.sh are copies, text files only. Moku drops their scripts, hooks and tool rights. The addresses are the ones the `skills` command line tool uses: they need no key but are not documented, so only adding a skill depends on them.

## Replies

A reply runs on the server, one per task, and is saved when it ends, even with no page open. A page that comes back joins it. Only `DELETE …/reply` stops it. It lives in memory, so a server restart ends it. Messages sent meanwhile wait in the browser tab. Moku sends the conversation to the model itself: past 60,000 characters it summarises the older part once and keeps that in `.data/summaries`.

## Notifications

Call `notify(to, news)` from any process that has `DATABASE_URL`, the night engine included. It never throws. Each person has one row per `key`, so later news about the same job or conversation replaces the earlier news and is unread again. `href` says where the person can act: a path in Moku or an address on GitHub. A new kind needs an entry in `contract.ts` and one in `ui/kinds.ts`.

PostgreSQL's `LISTEN` and `NOTIFY` carry the news to every web process, which has one listening connection for all its streams. That needs a direct connection, not a pooler in transaction mode. In the browser one tab holds the stream and passes events to the others. A stream ends after ten minutes and connects again, which checks the login. Rows are deleted after 60 days.

Agents appear with their character. News without an agent has an icon only.

## GitHub

Each Moku registers its own GitHub app through GitHub's manifest flow, and the user picks its repos. The app's private key is in `.data/github.json` and never reaches the browser, a log or an agent. Moku swaps it for tokens that last an hour. Work on a project uses a token for that one repo. The night engine uses `GH_TOKEN` when it is set, else such a token, renewed every ten minutes. The app could merge, because GitHub has no smaller right for pushing a branch, so protect `main` in the target repo.

## SonarQube

The user pastes one SonarQube Cloud token in Settings. It is kept in `.data/sonar.json` and only goes to SonarQube and its scanner. Moku finds the organization, creates a project per repo and scans the code itself with `@sonar/scan`, which brings its own Java. SonarQube gets no access to GitHub. A project is private there unless GitHub shows the repo to everyone.

A new commit of a project is scanned once, one project at a time. At night Moku scans `main` when it has changed and each pull request before it is marked ready, so the quality gate does not depend on a SonarQube import. The scanner works in a throwaway copy without the repo's `sonar-project.properties`, because those settings can start programs or send the token elsewhere.

## Plans

Each plan has one entry in `accounts/server/programs.ts`: ChatGPT through Tirion, Cursor and Grok through Grok Build (`grok`). Both programs keep their own sign-in, in `.data/tirion` and `.data/grok`, apart from the user's. The Cursor plan is for testing in conversations. Agents, crews and nights use ChatGPT (`nightProvider`).

In a conversation the programs are started by `conversation/server/agent-run.ts`. Grok runs in its sandbox, with the profile Moku writes to `.data/grok/.grok/sandbox.toml`, and does not start without it. On Linux that needs `bubblewrap`.

An image in a reply is shown as a link, because an image that loads by itself could carry text from the repo to a stranger.

## Tirion

Moku starts Tirion with a short list of environment variables and with `TIRION_DISABLE_TRACE_UPLOADS=1`. Some Tirion builds otherwise upload whole sessions, with prompts and file contents, to its maker. Keep both when you add a way to start it.

## Access

`src/proxy.ts` checks the session on every request: pages go to `/login`, the API answers 401. Only the login screens, their pictures and `/api/v1/auth` are open. On a new install every page goes to `/signup`.

Accounts are for getting in, not for keeping people apart: everyone shares the projects, the agents and the connected plans. So a production build takes new accounts only with `MOKU_INVITE_CODE`. PostgreSQL holds the accounts, sessions and notifications: projects, tasks and messages are files in `.data`. After a change to `src/modules/auth/server/auth.ts` that adds fields or plugins, run `pnpm db:migrate`. A session lasts 30 days. `pnpm reset-password you@example.com` sets a new password and ends that account's sessions.
