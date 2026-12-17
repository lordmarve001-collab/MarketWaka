# Increment 0 progress report

1. **Increment name, date, commit range**
   - Increment 0: Foundation
   - 2026-12-17
   - Commit range: `a17c152` (chore(repo): scaffold monorepo) .. `a268ae1` (fix(worker): run dev watch mode via node --watch), 16 commits, all Conventional Commits, one task per commit.

2. **Shipped (each task 0.1 to 0.14)**

   | Task                       | Status | Summary                                                                                                                                                   |
   | -------------------------- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
   | 0.1 Monorepo scaffold      | Done   | pnpm workspaces + Turborepo pipelines, strict tsconfig, ESLint flat config, Prettier, Husky (lint-staged, commitlint)                                     |
   | 0.2 Shared package         | Done   | `parseEnv`, `Result`/`ok`/`err`, health schemas (realigned to section 5), Vitest                                                                          |
   | 0.3 Local infrastructure   | Done   | Compose: PostgreSQL 16, Redis 7, MinIO + bucket init, Mailpit; profiles, healthchecks, `infra:*` scripts                                                  |
   | 0.4 Database package       | Done   | Prisma baseline migration (`pgcrypto`, `citext`), singleton client, seed, `db:*` scripts, `db:check`                                                      |
   | 0.5 API skeleton           | Done   | NestJS: env validation, pino logging + request ids + redaction, helmet/CORS/validation pipe, error filter, Terminus health, Swagger, Jest suites          |
   | 0.6 Worker skeleton        | Done   | BullMQ `system` queue with `ping` job/processor, API debug ping endpoint (local only), graceful shutdown, tests                                           |
   | 0.7 UI package             | Done   | Tailwind v4 tokens (light/dark via `data-theme`), Button/Card/Badge/Skeleton, Vitest + Testing Library, contrast tests                                    |
   | 0.8 Web skeleton           | Done   | Next.js App Router, next-intl (`en`, `pcm`), responsive shell (sidebar/bottom nav), `/design`, manifest + icons, `/api/health`, Vitest + Playwright smoke |
   | 0.9 AI service             | Done   | FastAPI + uv: internal-token guard, `/v1/ping`, structured logs with request id, `uv run` package scripts, pytest                                         |
   | 0.10 Dockerfiles and stack | Done   | Multi-stage Dockerfiles (api, worker, web standalone, ai), non-root, healthchecks, `.dockerignore`, Compose app profile, `stack:up`                       |
   | 0.11 CI                    | Done   | GitHub Actions (node/python/docker/security jobs, concurrency), Dependabot, badge; deliberate lint error proven red then green                            |
   | 0.12 Error reporting       | Done   | Sentry in api/worker/web (client+server)/ai, service/environment/release tags, scrubbing, debug routes, CI source-map env                                 |
   | 0.13 Documentation         | Done   | README, CONTRIBUTING, ADRs 0001-0005, local-dev runbook, report template                                                                                  |
   | 0.14 Verification script   | Done   | `pnpm verify`: lint, typecheck, test (all packages + Python), build, throwaway-DB `db:deploy`, stack smoke + teardown; per-stage summaries                |

3. **Deferred or cut, with reasons**
   - Gate row 10 (real Sentry delivery) is not verified: no Sentry account/DSNs were available in this environment. Code paths, tags, scrubbing and empty-DSN behaviour are verified by tests; the owner must run the debug routes with real DSNs.
   - Test coverage metrics: no coverage tool is configured yet.
   - Auth, users, businesses, ledger, inventory, WhatsApp, money logic, AI models, billing and offline support are out of scope for Increment 0 by design.

4. **Gate results**

   | #   | Check            | Result           | Evidence                                                                                                                                                                                                     |
   | --- | ---------------- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
   | 1   | Clean install    | Pass             | Fresh clone `pnpm install` (pnpm 12.29.0) exit 0, no peer-dependency errors                                                                                                                                  |
   | 2   | One-command dev  | Pass             | `pnpm infra:up` then `pnpm dev`: web 200, api 200, ai 200, worker "system worker started"                                                                                                                    |
   | 3   | Full verify      | Pass             | `pnpm verify`: all stages PASS (lint, typecheck, test, build, db:deploy throwaway, smoke checks 200/200/200/200, teardown)                                                                                   |
   | 4   | CI               | Pass             | Run 50054832021 on `a268ae1`: Node, Python, Docker, Security all success; PR #6 failed on a deliberate `console.log` lint error, then all jobs passed after the fix                                          |
   | 5   | Health           | Pass             | `web /api/health` `{"status":"ok","service":"web",...}`, `api /health` `service:"api"`, `ai /health` `service:"ai"` - all 200                                                                                |
   | 6   | Readiness        | Pass             | Live: `/ready` 200 ok; Postgres stopped -> 503 `{"status":"degraded","checks":{"database":"fail","redis":"ok"}}`; restarted -> 200                                                                           |
   | 7   | Queue round trip | Pass             | `POST /internal/debug/ping` -> `{"jobId":"10","pong":true,...}`; worker logs "ping job received/completed"                                                                                                   |
   | 8   | AI guard         | Pass             | `POST /v1/ping` without token -> 401 `UNAUTHENTICATED` error shape; with token -> 200 `{"pong":true}`                                                                                                        |
   | 9   | Migrations       | Pass             | `db:deploy` on fresh DB applies `0000_baseline`; second run "No pending migrations to apply"; repeated on a throwaway DB in `pnpm verify`                                                                    |
   | 10  | Error reporting  | **Not verified** | Needs real DSNs (unavailable here). Verified instead: scrubbers redact sensitive fields, tags are set, debug routes gated, empty DSN sends nothing and crashes nothing                                       |
   | 11  | Containers       | Pass             | `pnpm stack:up` all eight services healthy; `docker run ... id` -> api/worker/web `uid=100(marketwaka)`, ai `uid=10001(app)`                                                                                 |
   | 12  | UI               | Pass             | Playwright smoke green on mobile (412px) and desktop (1280px); `en` and `pcm`; theme toggle test; `/design` shows both themes                                                                                |
   | 13  | Accessibility    | Pass (automated) | WCAG AA ratios: primary 5.23:1, body/surface 15.76:1 (light) and 16.18:1 (dark); Button focus + Enter/Space tests; native focusable shell controls. No manual screen-reader audit yet                        |
   | 14  | Docs             | Pass with caveat | README followed in a fresh clone: install, env, infra, db deploy and running-stack reachability all worked. The step-5 image build was blocked by this machine's intermittent Docker VM DNS, not by the docs |

5. **Exact versions in use**

   | Tool       | Version                                          |
   | ---------- | ------------------------------------------------ |
   | Node.js    | 26.15.0 (LTS "Lithium"; work machine ran 26.9.0) |
   | pnpm       | 12.29.0                                          |
   | Next.js    | 16.5.1                                           |
   | NestJS     | 12.6.3                                           |
   | Prisma     | 6.19.3                                           |
   | PostgreSQL | 16.16                                            |
   | Redis      | 7.2.17                                           |
   | Python     | 3.13.15 locally (requires >=3.12)                |
   | FastAPI    | 0.168.0                                          |

   Also pinned: TypeScript 6.0.3, React 19.3.1, Tailwind CSS 4.3.5, BullMQ 6.7.14, Zod 4.6.7, Sentry JS 11.27.0 / sentry-sdk 3.1.0, uv 0.13.15, Turborepo 2.11.14, Vitest 5.1.2, Jest 30.5.2, Playwright 1.66.0, structlog 26.1.0, pydantic-settings 2.16.4.

6. **Migrations applied and manual steps required**
   - Applied: `0000_baseline` only (enables `pgcrypto` and `citext`; no tables).
   - Manual steps: `cp .env.example .env`; on hosts where another PostgreSQL owns port 5432, set `POSTGRES_PORT=15432` in `.env` and point `DATABASE_URL` at `localhost:15432`; install `uv` for the AI service; `pnpm --filter web exec playwright install chromium` for e2e.

7. **Test summary**

   | Package | Framework                | Tests                       |
   | ------- | ------------------------ | --------------------------- |
   | shared  | Vitest                   | 13                          |
   | ui      | Vitest + Testing Library | 26                          |
   | api     | Jest + Supertest         | 21 (7 suites)               |
   | worker  | Jest                     | 7 (3 suites)                |
   | web     | Vitest                   | 9 (5 files)                 |
   | web e2e | Playwright               | 2 (1 test x mobile/desktop) |
   | ai      | pytest                   | 11                          |

   Total: 87 unit/integration tests + 2 e2e. All passing; no known failures. Coverage is not measured yet.

8. **Decisions made, linked to ADRs, including deviations**
   - ADR 0001 stack and monorepo, ADR 0002 data conventions, ADR 0003 append-only ledger, ADR 0004 tenancy model, ADR 0005 channel strategy.
   - TypeScript pinned to 6.0.3 (not 7.x): `typescript-eslint` 8.75 peers `typescript <6.1`.
   - Prisma pinned to 6.19.3 (not 7.x): section 2's schema contract (datasource `url`, `postgresqlExtensions` preview) is the Prisma 6 form; Prisma 7 requires a driver adapter and a config file.
   - MinIO: the official Docker Hub images were removed in 2026, so `pgsty/minio:RELEASE.2026-08-04T00-00-00Z` (maintained downstream) is used, documented in the compose file and README.
   - Postgres is exposed on host port 15432 on this machine (a native PostgreSQL 18 owns 5432); the committed default stays 5432.
   - Gitleaks runs as the pinned `v8.30.1` image rather than the action (the action's diff range breaks on root-commit pushes); `setup-uv` is pinned to `v10.4.2` (no floating major tag exists).
   - Worker dev runs `node --watch --import tsx` because `tsx watch` produces no output under Turborepo on Windows.
   - `pino-pretty` is a runtime dependency in api/worker because local containers run with `APP_ENV=local` and use the pretty transport.
   - Health/error shapes were initially conventional placeholders (section 5 was not yet available) and were realigned exactly to section 5 (`service`, `uptime_s`, `checks.database/redis`, `request_id`, stable error codes) in task 0.14.

9. **Known issues and risks for Increment 1**
   - Sentry delivery is unverified end to end (needs real DSNs); the debug routes and tags should be smoke-tested by the owner before relying on it.
   - GitHub currently reports 8 Dependabot vulnerabilities on `main` (2 high, 5 moderate, 1 low) plus open major-update PRs (Prisma 7, TypeScript 7); these need triage and deliberate upgrades.
   - No coverage measurement yet.
   - Docker VM networking on this machine is flaky (DNS failures during image builds); CI on GitHub runners is the authoritative build signal.
   - The web app is placeholder-only (no data fetching); the shell, i18n and theme foundations are ready for feature pages.
   - Section 7 of the build document was not available when the report template was created; `_template.md` follows the working-rules fields and should be reconciled if section 7 differs.

10. **Confirmation line**
    - Reviewed and approved to proceed to Increment 1: ____
