# Cloud tasks, round 2

Read [brief.md](brief.md), [architecture.md](architecture.md) and `AGENTS.md` first. The rules under "How to work" in the brief apply: few tests, small files, one branch and one PR per task into `main`, no merging, commits authored by the repo owner, no AI line in commits or PRs.

The tasks don't depend on each other. Work only in the files your task owns. If you need a change elsewhere, describe it in the PR.

**Do not touch**, because this is being changed locally now: `src/modules/conversation`, `src/modules/agents`, `src/modules/accounts`, `src/modules/auth`, `src/proxy.ts`, `src/modules/night/server/agents`, `src/modules/night/server/crew.ts`, `src/app/api/v1/tasks/[taskId]/messages`, `src/app/api/v1/tasks/[taskId]/reply`.

You have no ChatGPT sign-in, GitHub token for a target repo, or Sonar token. Say in the PR what you could not test.

## A. Rehearse the Linux install (first)

Owns `deploy/` and `docs/deploy.md`.

Follow `docs/deploy.md` on a clean Linux machine, word for word: Node, pnpm, PostgreSQL, Tirion, `gh`, build, `next start` with an account created through the invite code, and `pnpm night` up to the point where it says ChatGPT is not connected. No Docker. Run `pnpm test` on Linux too, the crash tests above all. Check the units with `systemd-analyze verify` if systemd does not run. Fix what is wrong or missing in the guide and the units.

## B. Night jobs in the inbox

Owns `src/modules/tasks`, `src/modules/night/server/read/` (new) and `src/modules/night/server/index.ts` (new).

The inbox shows sample jobs. Make it show the engine's jobs from `state/` (`MOKU_STATE_DIR`, shapes in `src/modules/night/contract.ts`).

- The web app only reads `state/`, and the engine never writes `.data/`. Do not import the runner's store into the web app if that brings in write functions.
- A job belongs to the project whose `repo` matches `night.json`, whatever the case. Without such a project it is not shown.
- `listTasks` and `getTask` return a night job as a `Task` with a stable id made from the repo and the job id, so its conversation keeps working. Ids must pass `idSchema`.
- Title, `unread` and `settled` of such a task are the user's, so keep them in `.data/`. A job that moves to `ready` or `needs_you` becomes unread once.
- `state/` may be missing, or its files replaced at any moment. That must never break the inbox.
- While a night runs, the list refreshes by itself every few seconds.
- The details panel shows the job's own lines of `run.jsonl` as a short timeline.

## C. GitHub in the app

Owns `src/modules/github` (new), `src/modules/projects`, and new routes `src/app/api/v1/projects/[projectId]/pulls`, `.../issues`.

- Server code talks to the GitHub REST API with `MOKU_GITHUB_TOKEN`. The token never reaches the browser, a log, an error or a Tirion process. Without a token, public repos still work read-only and the UI says what is missing.
- Adding a project checks that the repo exists and what the token may do there, takes its name and default branch, and explains a refusal in one sentence.
- `GET .../pulls` lists the PRs from `moku/` branches: state, draft, checks, review decision, unread comments since the last look. Poll every 60 seconds while the page is visible, and use ETags so it does not use up the rate limit.
- `POST .../issues` creates an issue, only after the user confirms its title and text in a dialog. An option adds the `moku` label, which puts it first in the night's queue.
- Export the PR status and the issue dialog from `src/modules/github/ui`, with one usage example in the PR. They are placed in the inbox after B and C are merged.
- Nothing here merges, closes or pushes.

## D. Hackathon entry

Owns `README.md` and new files in `docs/submission/`.

README with what Moku does, a diagram of the night, how Omega and Tirion are used, setup, and limits. In `docs/submission/`: the submission text and a shot list with narration for a demo video of 2 to 3 minutes. Read the [rules](https://www.wemakedevs.org/hackathons/nightshift/rules) and list what is still missing. Mark every number that must come from the real run as `TODO(run)`. Never invent results. The repo has no licence yet: list that as an open point, do not add one.
