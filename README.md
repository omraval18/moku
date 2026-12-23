# Moku

**SonarQube issues in by night. Checked pull requests out by morning.**

Moku is a self-hosted workbench for overnight code fixes. Add a GitHub project, connect SonarQube Cloud and a ChatGPT plan, then let the night engine work through issues one file at a time. A person reviews and merges the resulting pull request; Moku never merges.

The web app includes a task inbox, project and crew settings, conversations, and notifications that link back to the work that needs attention.

## Project status

The workspace UI, API and night engine are implemented. The engine has completed a full rehearsal using stand-ins for GitHub and SonarQube, but has not yet run a real night. Sample projects and tasks are demo data.

## Get started

Requirements: Node.js 24 or later, pnpm, and PostgreSQL. On macOS, install and start PostgreSQL with:

```bash
brew install postgresql@17
brew services start postgresql@17
```

Then set up the app:

```bash
pnpm install
createdb moku
cp .env.example .env.local
```

Set `BETTER_AUTH_SECRET` in `.env.local` (for example, generate one with `openssl rand -base64 32`), then run:

```bash
pnpm db:migrate
pnpm seed       # optional sample data
pnpm dev        # http://localhost:3000
```

The first visit lets you create an account. Accounts share projects and connected plans; configure `MOKU_INVITE_CODE` to restrict sign-up on a server. See [deployment instructions](docs/deploy.md) before exposing an instance.

### Environment

`.env.example` is the source of truth for available settings. The main variables are:

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection for accounts, sessions and notifications. |
| `BETTER_AUTH_SECRET` | Secret used to sign session cookies. |
| `BETTER_AUTH_URL` | The exact address used to open Moku. |
| `MOKU_INVITE_CODE` | Optional invite gate for sign-up; required to allow sign-up in production. |
| `MOKU_DATA_DIR` | Data directory (default: `.data`). |
| `MOKU_WORK_DIR` | Project code copies (default: `~/.moku`); keep it outside Moku's directory. |

## Connect services

- **Plans:** Install the [Tirion CLI](https://www.tirioncode.com), then connect ChatGPT from Plans. Moku uses your plan rather than an API key. You can optionally connect a Cursor account for trying other models in conversations; nights use ChatGPT.
- **GitHub:** In Settings, connect GitHub and create a Moku GitHub App through the guided flow. Choose the repositories Moku can access. You can then add projects, view pull requests and create issues without a personal token.
- **SonarQube Cloud:** In Settings, connect SonarQube and provide a token. Moku creates a project per repository and scans on project setup, code changes and before marking a pull request ready. Scans send the project code to SonarQube Cloud.

## Run a night

1. Install the [Tirion CLI](https://www.tirioncode.com) and GitHub CLI (`gh`).
2. Connect ChatGPT, GitHub and SonarQube as described above.
3. Add the project, configure its crew with an implementer and at least one reviewer or security agent, and confirm the project is ready.
4. Set `MOKU_REPO=owner/name` in the environment (see `.env.example`).
5. Run `pnpm night`.

The main agent plans the work, an implementer changes the target file and its test, and the Judge runs checks. Reviewers and security agents inspect the diff; the Clerk opens a draft pull request, and the quality gate checks the exact commit. Failed checks return the job for another attempt. Omega checkpoints each step so an interrupted night can resume. A person merges only after the pull request is marked ready.

For a persistent Linux server, follow [docs/deploy.md](docs/deploy.md). The night engine is a separate process from the web app.

## Commands

| Command | Purpose |
| --- | --- |
| `pnpm dev` | Start the development server. |
| `pnpm build` / `pnpm start` | Build and run the production app. |
| `pnpm night` | Run the night engine. |
| `pnpm night:report` | Generate `state/report.html`; set `TZ` for the report's time zone. |
| `pnpm test` | Run the tests. |
| `pnpm typecheck` / `pnpm lint` | Check types and code style. |
| `pnpm format` | Apply the formatter. |
| `pnpm seed` | Add sample data (`--force` replaces existing data). |

## Project layout

Feature code is organized into modules such as `projects`, `tasks` and `conversation`. Each module separates its contract, server services, client API and UI. See [docs/architecture.md](docs/architecture.md) for module boundaries and the API reference. Application data is stored as files in the data directory, so run only one server process per data directory.

## AI tools

- Claude: project spec, logo, avatars and landing page.
- Claude Code: repository code.
