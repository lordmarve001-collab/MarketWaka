# MarketWaka

[![CI](https://github.com/lordmarve001-collab/MarketWaka/actions/workflows/ci.yml/badge.svg)](https://github.com/lordmarve001-collab/MarketWaka/actions/workflows/ci.yml)

WhatsApp-native AI bookkeeping and inventory platform for Nigerian informal traders.

## Increment 0 — foundation

This repository currently contains only the Increment 0 foundation: pnpm workspaces,
Turborepo pipelines, shared TypeScript/ESLint/Prettier configuration, Git hooks, the
`@marketwaka/shared` package, and local infrastructure. No application features exist yet.

### Prerequisites

- Node.js 26.15.0 (see `.nvmrc`; `engines` allows the Node 26 LTS line)
- pnpm 12.29.0 (see `packageManager` in `package.json`)
- Docker with Compose v2+ (for local infrastructure)

### Commands

```sh
pnpm install
pnpm lint
pnpm typecheck
pnpm build
pnpm test
```

### Local infrastructure

```sh
cp .env.example .env   # once: local environment (defaults are safe for local dev)
pnpm infra:up          # start PostgreSQL, Redis, MinIO (+bucket init) and Mailpit
pnpm infra:logs
pnpm infra:down        # stop containers (including app profile), keep data volumes
pnpm infra:reset       # stop containers and drop data volumes
pnpm stack:up          # build and start the full stack, app services included
```

Services and host ports: PostgreSQL 16 on 5432, Redis 7 on 6379, MinIO API on 9000,
MinIO console on http://localhost:9001, Mailpit UI on http://localhost:8025 and SMTP on 1025. Credentials are the local defaults from `.env.example` (`marketwaka` / `minioadmin`);
the `minio-init` job creates the `marketwaka-dev` bucket. The `app` Compose profile runs
api (4000), worker (no port), web (3000) and ai (8000) from the multi-stage Dockerfiles in
`infra/docker/`; `pnpm stack:up` builds them, waits for every healthcheck, and leaves the
whole system running. App services read the repo-root `.env` (via Compose `env_file`, with
container-network hosts such as `postgres` and `redis` overriding the localhost values).

Note on the MinIO image: the official `minio/minio` Docker Hub images were removed in 2026
and the upstream project archived. Local infrastructure therefore uses `pgsty/minio`, a
maintained downstream build pinned to `RELEASE.2026-08-04T00-00-00Z`, with the same
server/console ports and health endpoint as upstream.

### Toolchain notes

- TypeScript is pinned to 6.0.3 because `typescript-eslint` 8.75.0 declares a peer
  range of `typescript >=4.8.4 <6.1.0`; the latest TypeScript 7.x line is outside
  that range.
- `eslint-plugin-import-x` is used to implement the required import-ordering rule,
  which neither ESLint core nor `typescript-eslint` provides.
