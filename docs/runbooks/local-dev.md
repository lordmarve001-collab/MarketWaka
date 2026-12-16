# Runbook: local development

Everything a developer needs to start, reset and debug the local stack.

## Prerequisites

- Node.js 26.15.0 (`.nvmrc`), pnpm 12.29.0, Docker Desktop, Python 3.12+ with uv for the AI service.
- First time only: `pnpm install`, then `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).

## Starting

```sh
pnpm infra:up        # PostgreSQL, Redis, MinIO (+ bucket init), Mailpit
pnpm db:deploy       # apply committed migrations
pnpm dev             # all apps with hot reload (Turbo)
```

or the whole system in Docker (production-shaped images):

```sh
pnpm stack:up
```

Endpoints: web <http://localhost:3000>, API <http://localhost:4000> (`/health`,
`/ready`, `/docs`), AI <http://localhost:8000>, MinIO console <http://localhost:9001>,
Mailpit <http://localhost:8025>.

## Stopping

```sh
pnpm infra:down      # stop containers (incl. app profile), keep volumes
```

## Resetting

```sh
pnpm infra:reset     # stop and DROP volumes (database, redis, minio)
pnpm infra:up
pnpm db:deploy
# or, to drop/recreate/migrate/seed only the database:
pnpm db:reset
```

## Debugging

- **Logs**: `pnpm infra:logs` (follow), or `docker compose -f infra/compose/docker-compose.yml logs -f api worker web ai`.
- **Service health**: `curl http://localhost:4000/ready` shows Postgres/Redis status and latency;
  `curl http://localhost:8000/health` and `http://localhost:3000/api/health` for the others.
- **Database access**: `pnpm db:studio`, or
  `docker exec -it marketwaka-postgres-1 psql -U marketwaka -d marketwaka`.
  `pnpm db:check` prints the Postgres version and confirms `pgcrypto`/`citext`.
- **Redis**: `docker exec -it marketwaka-redis-1 redis-cli ping`.
- **Queue debugging**: `POST http://localhost:4000/internal/debug/ping` (local only) enqueues
  a system job; the worker log shows `ping job received` / `ping job completed`.
- **Sentry debug routes** (local/staging only): `POST /internal/debug/sentry-error` (API),
  `GET /api/debug/sentry-error` (web), `GET /debug/sentry-error` with
  `x-internal-token` (AI), and the worker's `debug-error` job. With an empty DSN they are
  no-ops; nothing is sent.

### Most likely failures

| Symptom                                              | Cause                                                            | Fix                                                                                                                                                        |
| ---------------------------------------------------- | ---------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `port is already allocated` / API `P1000` auth error | Another service owns the port (e.g. a native PostgreSQL on 5432) | `Get-NetTCPConnection -LocalPort 5432`; stop it, or set `POSTGRES_PORT=15432` in `infra/compose/.env` and `DATABASE_URL=...@localhost:15432/...` in `.env` |
| `failed to connect to the docker API`                | Docker Desktop not running                                       | `docker desktop start`, wait for `docker ps`                                                                                                               |
| Stale data / weird migration state                   | Old volumes                                                      | `pnpm infra:reset` then `pnpm infra:up` and `pnpm db:deploy`                                                                                               |
| Containers run old code                              | Images not rebuilt                                               | `pnpm stack:up` rebuilds them                                                                                                                              |
| `ERR_PNPM_IGNORED_BUILDS`                            | pnpm blocked a dependency build script                           | Approve it in `allowBuilds` (`pnpm-workspace.yaml`)                                                                                                        |
| `@prisma/client did not initialize`                  | Prisma client not generated                                      | `pnpm --filter @marketwaka/db run build`                                                                                                                   |
