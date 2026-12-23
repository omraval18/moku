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
| GET, POST | `/api/v1/projects/:projectId/scan` | `Scan`: what SonarQube found and the 100 worst issues, POST scans again |
| GET, PUT, PATCH, DELETE | `/api/v1/sonar` | `SonarConnection`: PUT takes a token, PATCH picks the organization, 204 disconnects |
| GET, POST | `/api/v1/tasks` (`?projectId=`) | `Task[]` newest first, each with `working` while a thread runs, `Task` |
| GET, PATCH, DELETE | `/api/v1/tasks/:taskId` | `Task`, `Task`, 204 |
| GET, POST | `/api/v1/tasks/:taskId/messages` | `MokuMessage[]`, AI SDK UI message stream (`model` in the body, from `/models`) |
| GET, DELETE | `/api/v1/tasks/:taskId/reply` | the running reply from its start or 204, 204 stops it |
| GET | `/api/v1/tasks/:taskId/threads` | `ThreadList`: the task's threads, and whether the main agent is writing |
| GET, POST | `/api/v1/tasks/:taskId/threads/:threadId/messages` | like `messages`, for one thread |
| GET, DELETE | `/api/v1/tasks/:taskId/threads/:threadId/reply` | like `reply`, 204 stops the thread |
| GET | `/api/v1/tasks/:taskId/changes` | `Changes`: what the agents changed in it, as diffs |
| POST | `/api/v1/tasks/:taskId/pull` | `Changes` after the branch is on GitHub with a draft pull request |
| POST | `/api/v1/tasks/:taskId/pull/review` | `{ url }` of the review on GitHub: the main agent's last message |
| GET, POST | `/api/v1/tasks/:taskId/scan` | like the project's `scan`, for the conversation's pull request |
| GET | `/api/v1/accounts` | `Account[]` |
| POST, DELETE | `/api/v1/accounts/:provider/login` | `DeviceLogin` (`chatgpt` or `cursor`), 204 cancels |
| DELETE | `/api/v1/accounts/:provider` | 204, signs out |
| GET | `/api/v1/models` | `PlanModel[]` of the connected plans |
| GET, PUT | `/api/v1/projects/:projectId/crew` | `Crew`: main agent, subagents, project instructions |
| GET | `/api/v1/projects/:projectId/pulls` | `Pull[]`, the open pull requests |
| POST | `/api/v1/projects/:projectId/pulls/:number/review` | the new `Task` that reviews it |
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

A project has one main agent and the subagents it may use. In a conversation the main agent only reads, so that it stays free for the user. It answers, or writes a short sentence and a JSON object (`conversation/server/actions.ts`) that starts threads, sends a follow-up to one or stops one. Moku takes the object out of the answer, also when it cannot read it. `@Name` in the main conversation opens or continues that agent's thread without the main agent. A crew without an implementer changes code in threads too, the main agent's own when it has no subagents. At night the main agent plans, the first implementer writes, and every reviewer and security agent must approve.

## Threads

A thread is a conversation of its own inside a task, between one agent and whoever asks it, and runs in the background. `.data/threads/<taskId>.json` holds their summaries, and their messages are stored like the main conversation's, under the thread's id. It has its own reply, so streaming, joining, stopping and drafts work the same way.

- Per task only one thread that may write runs at a time. The others wait as `queued`. Readers handed over together with a writer wait for it.
- When all threads of one handoff have ended, the main agent gets their reports and writes one message by itself, once it is free. A message from the user goes first. There is no report when every thread was stopped. It may hand over 3 times before the user has to write again.
- A thread the user started or wrote to notifies them itself. For handed-over work only the report does.
- After a restart, threads that were at work are `stopped`, keep their draft and go on with a message. Reports that were still due are not written.

## Project code

Moku keeps a read-only copy of the newest commit of each project in `~/.moku/code`, or in `MOKU_WORK_DIR`. It is made when a project is added and checked again, at most once a minute, before a reply. The folder is outside Moku's own on purpose: an agent that works in it cannot reach `.env.local` or `.data`. Links, agent settings and hooks in the repo are left out. No agent writes there. A project without a copy says why in Project setup, and agents say the same.

## Workspaces

In a thread an implementer reads, edits and runs commands. A crew without one lets every agent do so. The first time such an agent works, the conversation gets its own copy of the project in `~/.moku/chats/<taskId>`, a git worktree on a branch `moku/…`. The others then read that copy too.

- Commands run in Tirion's sandbox (`--shell-sandbox required`). They read the project, system files and the folders of node, write only the project and have no network. The read limits are in `.data/tirion/config/user-settings.toml`, which Moku writes, because a repo may only make them stricter. What the sandbox refuses is a step marked "Not allowed", and the agent goes on (`refuseRequests`).
- Git does not work there. Moku runs git itself, with the git data outside the folder and named in each command, commits after every writing run, also a stopped or failed one, and leaves out settings that could start programs (`agentSettings`).
- Moku installs the packages, once per copy and without the repo's scripts. Repos that use Yarn get none.
- "Open pull request" is refused while a thread is changing code or waiting to.
- "Open pull request" pushes the branch and opens a draft. Nothing is pushed before that, never to the default branch, and Moku never merges.
- "Review" next to a pull request starts a conversation whose copy is that pull request (`code/server/review.ts`). SonarQube scans it like one of ours. "Post review" puts the main agent's last message under it as a comment, never as an approval, and "Update" pushes fixes to its branch unless it comes from a fork.
- Agents that only read get the diffs in the facts, up to 30,000 characters.
- The copy is deleted with its conversation.

A run may take two hours and 400 model requests, or 20 minutes and 80 for an agent that only reads (`limits` in `conversation/server/agent-run.ts`). An agent that is cut off goes on by itself, up to four runs in a row (`act.ts`).

## Steps

`agent-events.ts` reads the program's output, `steps.ts` turns each tool call into a `Step`, and the reply keeps it as a `data-step` part between the texts. Output and diffs are cut to a few thousand characters, so the history stays small. Conversations from before threads keep their `data-report` parts, and their steps name the report. Models do not get old steps again: they read the files, and the facts list what has changed.

## Skills

A short skill is part of its agent's prompt. A long one, or one with linked files, is a folder in `.agents/skills/moku-*` that the agent opens from there. In a conversation that is in the project's copy, or in an empty folder when there is none, and each agent is told about its own skills only. At night the folder is in the worktree, rewritten before every run and hidden from git, and reviewers who run side by side see each other's.

Skills from skills.sh are copies, text files only. Moku drops their scripts, hooks and tool rights. The addresses are the ones the `skills` command line tool uses: they need no key but are not documented, so only adding a skill depends on them.

## Replies

A reply runs on the server, one per conversation (a task's or a thread's), and is saved when it ends, even with no page open. A page that comes back joins it. Only `DELETE …/reply` stops it. A draft is saved every five seconds. A server restart ends the agents, but the draft and the changed files stay. Messages sent meanwhile wait in the browser tab. A page learns of replies it did not ask for, such as a report, from the thread list and joins them. Moku sends the conversation to the model itself: past 60,000 characters it summarises the older part once and keeps that in `.data/summaries`.

## Notifications

Call `notify(to, news)` from any process that has `DATABASE_URL`, the night engine included. It never throws. Each person has one row per `key`, so later news about the same job or conversation replaces the earlier news and is unread again. `href` says where the person can act: a path in Moku or an address on GitHub. A new kind needs an entry in `contract.ts` and one in `ui/kinds.ts`.

PostgreSQL's `LISTEN` and `NOTIFY` carry the news to every web process, which has one listening connection for all its streams. That needs a direct connection, not a pooler in transaction mode. In the browser one tab holds the stream and passes events to the others. A stream ends after ten minutes and connects again, which checks the login. Rows are deleted after 60 days.

Agents appear with their character. News without an agent has an icon only.

## GitHub

Each Moku registers its own GitHub app through GitHub's manifest flow, and the user picks its repos. The app's private key is in `.data/github.json` and never reaches the browser, a log or an agent. Moku swaps it for tokens that last an hour. Work on a project uses a token for that one repo. The night engine uses `GH_TOKEN` when it is set, else such a token, renewed every ten minutes. The app could merge, because GitHub has no smaller right for pushing a branch, so protect `main` in the target repo.

## SonarQube

`MOKU_SONAR_TOKEN` is an account for one's own team or a demo, because Sonar's terms do not allow sharing one with the public. A token pasted in Settings wins over it and is kept in `.data/sonar.json`. Both are for the whole Moku, not for one person. A token only goes to SonarQube and its scanner. Moku finds the organization, creates a project per repo and scans the code itself with `@sonar/scan`, which brings its own Java. SonarQube gets no access to GitHub. A project is private there unless GitHub shows the repo to everyone.

Project setup lists the issues of the last scan. Picking some starts a conversation that asks the main agent to have them fixed (`sonar/fix-request.ts`). Agents read the scan in the facts, so they can also answer questions about it. After "Open pull request" or "Update", Moku scans that commit in a clone of its own (`code/server/pushed.ts`) and shows the new issues and the quality gate below the changes. Moku sends no test coverage, so scans leave it out of the gate.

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
