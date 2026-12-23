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
| GET, POST | `/api/v1/projects` | `Project[]`, `Project` |
| GET, POST | `/api/v1/tasks` (`?projectId=`) | `Task[]` newest first, `Task` |
| GET, PATCH, DELETE | `/api/v1/tasks/:taskId` | `Task`, `Task`, 204 |
| GET, POST | `/api/v1/tasks/:taskId/messages` | `MokuMessage[]`, AI SDK UI message stream (`model` in the body, from `/models`) |
| GET | `/api/v1/accounts` | `Account[]` |
| POST, DELETE | `/api/v1/accounts/:provider/login` | `DeviceLogin` (ChatGPT only), 204 cancels |
| DELETE | `/api/v1/accounts/:provider` | 204, signs out (ChatGPT only) |
| GET | `/api/v1/models` | `PlanModel[]` of the connected plans |
| GET, PUT | `/api/v1/crew` | `Crew` |

Requests other than GET are refused when they come from another website.

A breaking change goes to `/api/v2`. Version 1 keeps its shape.
