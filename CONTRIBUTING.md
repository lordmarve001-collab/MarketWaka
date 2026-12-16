# Contributing

MarketWaka is built in increments; each task lands as one commit. This guide covers the
workflow, conventions and how to run the tests for each package.

## Branch naming

Use `<type>/<short-kebab-description>`, matching the commit type:

- `feat/web-app-shell`
- `fix/api-ready-check`
- `chore/infra-compose`
- `test/ci-lint-failure`
- `docs/adr-tenancy`

## Commits

- **Conventional Commits**, enforced by commitlint (`commit-msg` hook):
  `type(scope): summary`, imperative and lowercase summary.
  Types: `feat`, `fix`, `chore`, `docs`, `test`, `refactor`, `perf`, `ci`, `build`.
  Scopes follow the workspace: `repo`, `shared`, `db`, `api`, `worker`, `web`, `ui`,
  `ai`, `infra`, `ci`, `docs`.
  Examples: `feat(api): add health module`, `chore(infra): add local infrastructure compose`.
- **One task per commit.** Do not bundle unrelated changes; each commit should be a
  single reviewable unit that leaves the tree green.
- Staged files are linted and formatted by lint-staged (`pre-commit` hook). Do not bypass
  hooks (`--no-verify`) unless the hook itself is broken and you say why in the commit/PR.

## Pull requests

- CI (`.github/workflows/ci.yml`) must be green: Node (lint, typecheck, db:deploy, test,
  build), Python (ruff, mypy, pytest), Docker (all four images build) and Security
  (gitleaks; dependency review on PRs).
- Never commit secrets. `.env` files are gitignored; `.env.example` holds names and safe
  local defaults only.
- Pin exact dependency versions (no `^` or `~`) and record new pins in the progress report.

## Running tests per package

Start local infrastructure first (`pnpm infra:up`) for the suites that need Postgres or
Redis.

| Package    | Command                                  | Needs                                                                      |
| ---------- | ---------------------------------------- | -------------------------------------------------------------------------- |
| shared     | `pnpm --filter @marketwaka/shared test`  | —                                                                          |
| ui         | `pnpm --filter @marketwaka/ui test`      | —                                                                          |
| api        | `pnpm --filter @marketwaka/api test`     | Postgres, Redis                                                            |
| worker     | `pnpm --filter @marketwaka/worker test`  | Redis                                                                      |
| web (unit) | `pnpm --filter @marketwaka/web test`     | —                                                                          |
| web (e2e)  | `pnpm --filter @marketwaka/web test:e2e` | Playwright browsers (`pnpm --filter web exec playwright install chromium`) |
| ai         | `cd services/ai && uv run pytest`        | uv (syncs its own env)                                                     |

Lint and typecheck per package use the same filter, e.g.
`pnpm --filter api lint` and `pnpm --filter api run typecheck`. The whole workspace runs
with `pnpm lint`, `pnpm typecheck` and `pnpm test`.
