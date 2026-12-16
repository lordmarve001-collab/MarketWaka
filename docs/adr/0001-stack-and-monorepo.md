# 0001. Stack and monorepo

- Status: Accepted
- Date: 2026-12-12

## Context

MarketWaka is a WhatsApp-native bookkeeping and inventory product for Nigerian
informal traders. It needs an owner-facing web app, a REST API, background job
processing, a relational store with money-grade precision, a fast cache/queue backend,
and an AI service that will host models and WhatsApp-adjacent inference. These pieces
share contracts (schemas, types, design tokens), so they should live together and
version together.

## Decision

- **Next.js** (App Router, TypeScript) for the owner web app.
- **NestJS** (TypeScript) for the REST API.
- **BullMQ** on Redis for background jobs and queues.
- **FastAPI** (Python) for the AI service.
- **PostgreSQL** as the system of record; **Redis** for queues and caching.
- **pnpm workspaces + Turborepo** for the monorepo, with exact-pinned dependencies.
- The AI service is a **separate service** (own process, own `pyproject.toml`/`uv` env,
  own Dockerfile) inside `services/ai`, not embedded in the API.

## Why the AI service is separate

- Different language and runtime: the Python ML/AI ecosystem (models, WhatsApp-adjacent
  inference libraries) is not available with first-class support in Node.
- Independent scaling and resource limits: inference needs CPU/memory profiles that
  should not constrain the REST API.
- Isolation: model failures, heavy dependencies and long-running inference cannot take
  the API down; it is called over an internal HTTP boundary (`INTERNAL_AI_URL`) with an
  internal token.
- The Node workspaces stay small and fast to install, while `uv` manages the Python
  environment reproducibly.

## Consequences

- Two toolchains to maintain (Node/pnpm and Python/uv), both orchestrated by Turborepo
  through thin `package.json` wrappers.
- Cross-service contracts (health and error shapes) are defined once in
  `@marketwaka/shared` for TypeScript; the Python service mirrors them and is covered by
  its own tests.
- The monorepo allows atomic changes across API, worker, web, packages and AI.
- Pinned versions keep the build reproducible; upgrades are deliberate, via Dependabot
  proposals reviewed one at a time.
