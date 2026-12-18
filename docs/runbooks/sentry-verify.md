# Runbook: verify real Sentry delivery

The owner runs this with real DSNs. In this repository every Sentry client is
**disabled when its DSN is empty**, so a missing DSN silently sends nothing - this
runbook proves delivery per service.

## Preconditions

- A Sentry organization with four projects: `api`, `worker`, `web`, `ai`.
- Each project's DSN available.
- For web source-map upload (CI only): `SENTRY_AUTH_TOKEN`, `SENTRY_ORG`, `SENTRY_PROJECT`.

## 1. Configure DSNs

In `.env` (local) or the deployment secrets store:

```sh
APP_ENV=local            # or staging - debug routes only exist there
GIT_SHA=<short sha>      # becomes the `release` tag

SENTRY_DSN_API=<api dsn>
SENTRY_DSN_WORKER=<worker dsn>
SENTRY_DSN_WEB=<web server dsn>
NEXT_PUBLIC_SENTRY_DSN=<web browser dsn>   # baked into the client bundle at build
SENTRY_DSN_AI=<ai dsn>
```

Restart the services after changing `.env` (`pnpm stack:up` or the dev processes).

## 2. Trigger a test error per service

| Service       | Trigger                                                                                   | Route                    |
| ------------- | ----------------------------------------------------------------------------------------- | ------------------------ |
| api           | `curl -X POST http://localhost:4000/internal/debug/sentry-error`                          | enabled in local/staging |
| worker        | add a `debug-error` job to the `system` queue (BullMQ)                                    | enabled in local/staging |
| web (server)  | `curl http://localhost:3000/api/debug/sentry-error`                                       | enabled in local/staging |
| web (browser) | open `/en/design` in a browser with the client DSN set and throw from the console         | client instrumentation   |
| ai            | `curl -H "x-internal-token: $INTERNAL_AI_TOKEN" http://localhost:8000/debug/sentry-error` | enabled in local/staging |

With `APP_ENV=production` the routes return 404 by design.

## 3. Confirm in Sentry

For each event, open it in its project and check:

- `service` tag: `api`, `worker`, `web` or `ai`.
- `environment` tag equals `APP_ENV`.
- `release` tag equals `GIT_SHA`.
- The stack trace points at the debug route/handler.

## 4. Confirm scrubbing

Send a request carrying sensitive data with an auth header and a body of fake
sensitive fields, for example:

```sh
node -e "fetch('http://localhost:4000/internal/debug/sentry-error',{method:'POST',headers:{authorization:'Bearer dummy-value','content-type':'application/json'},body:JSON.stringify({phone:'+2348031234567',password:'dummy-value'})})"
```

In the Sentry event, request headers and body fields named like
phone/token/secret/password/authorization/cookie/email must show `[Redacted]` and the raw
values must not appear anywhere in the event.

## 5. Confirm source maps (web, CI builds)

Build with `SENTRY_AUTH_TOKEN`, `SENTRY_ORG` and `SENTRY_PROJECT` set (CI does this from
secrets). In Sentry the web event's stack trace should show original TypeScript frames,
not minified chunks.

## Troubleshooting

- **Nothing arrives**: confirm the DSN is non-empty in the running container
  (`docker exec marketwaka-api-1 env | findstr SENTRY`) and that the service was
  restarted after the change.
- **Tags missing**: the event was sent before init ran; check the service started with a
  DSN configured.
- **Values not redacted**: file a bug - redaction is tested and must cover every
  sensitive field.
