# MarketWaka

[![CI](https://github.com/lordmarve001-collab/MarketWaka/actions/workflows/ci.yml/badge.svg)](https://github.com/lordmarve001-collab/MarketWaka/actions/workflows/ci.yml)

WhatsApp-native AI bookkeeping and inventory platform for Nigerian informal traders.

A trader records sales, stock and debts by chatting on WhatsApp; MarketWaka keeps the
books, tracks stock and flags who owes what. The web app is a companion for owners who
want a bigger screen. This repository is the foundation (Increment 0): the monorepo,
local infrastructure, service skeletons and the shared packages every later increment
builds on.

## Prerequisites

- **Node.js 26.15.0** LTS (see `.nvmrc`) and **pnpm 12.29.0** (`packageManager` in
  `package.json`; enable with `corepack enable`, or `npm i -g pnpm@12.29.0`)
- **Docker Desktop** with Compose v2+ (for PostgreSQL, Redis, MinIO and Mailpit)
- **Python 3.12+** and **uv** (only needed for the AI service; `pip install uv`)

## Quick start (five steps)

1. Install the toolchain: Node 26.15.0, pnpm 12.29.0, Docker Desktop, and (optional) uv.
2. Install dependencies:

   ```sh
   pnpm install
   ```

3. Create your local environment file (safe local defaults; never commit `.env`):

   ```sh
   cp .env.example .env        # PowerShell: Copy-Item .env.example .env
   ```

4. Start the data services and apply the database baseline:

   ```sh
   pnpm infra:up
   pnpm db:deploy
   ```

5. Start the full system and open it:

   ```sh
   pnpm stack:up              # everything in Docker (api, worker, web, ai + infra)
   # or, for hot reload on the host:
   pnpm dev
   ```

Then open <http://localhost:3000> (web), <http://localhost:4000/health> and
<http://localhost:4000/ready> (API), <http://localhost:8000/health> (AI), and
<http://localhost:4000/docs> for the API reference (local/staging only). The MinIO
console is at <http://localhost:9001> and Mailpit at <http://localhost:8025>.

## Commands

| Command                                                       | What it does                                                     |
| ------------------------------------------------------------- | ---------------------------------------------------------------- |
| `pnpm install`                                                | Install all workspace dependencies                               |
| `pnpm dev`                                                    | Run every app in dev mode (Turbo)                                |
| `pnpm build`                                                  | Build all packages and apps                                      |
| `pnpm lint` / `pnpm typecheck` / `pnpm test`                  | Run across the workspace                                         |
| `pnpm format` / `pnpm format:check`                           | Format (or check) with Prettier                                  |
| `pnpm infra:up` / `infra:down` / `infra:reset` / `infra:logs` | Manage local data services (reset drops volumes)                 |
| `pnpm stack:up`                                               | Build and start the full system in Docker, wait for healthchecks |
| `pnpm db:migrate`                                             | Create/apply a dev migration                                     |
| `pnpm db:deploy`                                              | Apply committed migrations (CI and production)                   |
| `pnpm db:reset`                                               | Drop, recreate, migrate and seed the database                    |
| `pnpm db:seed` / `pnpm db:studio` / `pnpm db:check`           | Seed, browse, or verify the database                             |
| `pnpm --filter api test`                                      | Run one package's tests (see CONTRIBUTING.md)                    |
| `pnpm --filter web test:e2e`                                  | Run the Playwright smoke tests                                   |

### Ports

Web 3000 · API 4000 · AI 8000 · PostgreSQL 5432 · Redis 6379 · MinIO 9000 (API) and
9001 (console) · Mailpit 8025 (UI) and 1025 (SMTP).

## Repository structure

```
marketwaka/
├─ apps/
│  ├─ api/            NestJS REST API (health, config, logging, Sentry)
│  ├─ worker/         BullMQ background worker (system queue)
│  └─ web/            Next.js owner app: app shell, en/pcm locales
├─ services/
│  └─ ai/             FastAPI AI service, managed with uv
├─ packages/
│  ├─ db/             Prisma schema, baseline migration, seed, singleton client
│  ├─ shared/         Zod env/health schemas, Result type, parseEnv
│  └─ ui/             Design tokens and base components (Tailwind v4)
├─ infra/
│  ├─ compose/        docker-compose.yml (infra + `app` profile)
│  └─ docker/         Multi-stage Dockerfiles for api, worker, web, ai
├─ docs/
│  ├─ adr/            Architecture decision records
│  ├─ reports/        Progress reports
│  └─ runbooks/       Operational runbooks (see local-dev.md)
├─ .github/           CI workflow and Dependabot
└─ turbo.json, tsconfig.base.json, eslint.config.mjs, prettier.config.mjs
```

## Troubleshooting

- **Port already in use** (e.g. `5432`, `3000`, `4000`, `8000`, `6379`, `9000`): another
  service is listening. Find it with `Get-NetTCPConnection -LocalPort 5432` (PowerShell) or
  `netstat -ano | findstr :5432`, then either stop that service or remap the port. For a
  local PostgreSQL already running on 5432, set `POSTGRES_PORT=15432` in `.env` (it is
  also read by the `--env-file .env` stack commands) and point `DATABASE_URL` in `.env`
  at `localhost:15432`, then recreate the container with
  `docker compose -f infra/compose/docker-compose.yml up -d postgres`.
- **Docker not running** (`failed to connect to the docker API`): start Docker Desktop
  (`docker desktop start`) and wait until `docker ps` works.
- **Stale volumes or data**: `pnpm infra:reset` drops the volumes, then `pnpm infra:up`
  and `pnpm db:deploy` rebuild the database from scratch. Use `pnpm infra:down` (keeps
  data) for a plain stop.
- **Containers running an old build** after code changes: `pnpm stack:up` rebuilds the
  images before starting.

## Documentation

- Decision records: [`docs/adr/`](docs/adr/)
- Local development runbook: [`docs/runbooks/local-dev.md`](docs/runbooks/local-dev.md)
- Contributing guide: [`CONTRIBUTING.md`](CONTRIBUTING.md)

## Toolchain notes

- TypeScript is pinned to 6.0.3 because `typescript-eslint` 8.75.0 declares a peer range
  of `typescript >=4.8.4 <6.1.0`; the latest TypeScript 7.x line is outside that range.
- `eslint-plugin-import-x` implements the required import-ordering rule, which neither
  ESLint core nor `typescript-eslint` provides.
- The official `minio/minio` Docker Hub images were removed in 2026 and the upstream
  project archived, so local infrastructure uses `pgsty/minio`, a maintained downstream
  build pinned to `RELEASE.2026-08-04T00-00-00Z`.
