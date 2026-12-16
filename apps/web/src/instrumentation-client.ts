import * as Sentry from "@sentry/nextjs";

import { scrubSentryEvent, type ScrubbableEvent } from "./observability/sentry-scrub";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
const environment = process.env.NEXT_PUBLIC_APP_ENV ?? process.env.APP_ENV ?? "local";
const release = process.env.NEXT_PUBLIC_GIT_SHA ?? process.env.GIT_SHA ?? "local";

if (dsn) {
  Sentry.init({
    dsn,
    environment,
    release,
    tracesSampleRate: 0,
    beforeSend: (event) => scrubSentryEvent(event as unknown as ScrubbableEvent) as typeof event,
  });
  Sentry.setTag("service", "web");
  Sentry.setTag("environment", environment);
  Sentry.setTag("release", release);
  Sentry.setTag("runtime", "browser");
}
