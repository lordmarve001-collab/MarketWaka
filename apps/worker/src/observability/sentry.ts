import * as Sentry from "@sentry/node";

import type { WorkerEnv } from "../config.js";

const SENSITIVE_KEY_PATTERN = /phone|token|secret|password|authorization|cookie|email/i;

export interface ScrubbableRequest {
  data?: unknown;
  headers?: Record<string, string> | undefined;
}

export interface ScrubbableEvent {
  request?: ScrubbableRequest;
  extra?: Record<string, unknown>;
  contexts?: Record<string, Record<string, unknown>>;
  user?: Record<string, unknown> | null;
}

function scrubValue(value: unknown, seen: WeakSet<object>): unknown {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.startsWith("{") || trimmed.startsWith("[")) {
      try {
        return JSON.stringify(scrubValue(JSON.parse(trimmed) as unknown, seen));
      } catch {
        return value;
      }
    }
    return value;
  }
  if (Array.isArray(value)) {
    if (seen.has(value)) {
      return "[Circular]";
    }
    seen.add(value);
    return value.map((item) => scrubValue(item, seen));
  }
  if (typeof value === "object" && value !== null) {
    if (seen.has(value)) {
      return "[Circular]";
    }
    seen.add(value);
    const record = value as Record<string, unknown>;
    const scrubbed: Record<string, unknown> = {};
    for (const [key, entry] of Object.entries(record)) {
      scrubbed[key] = SENSITIVE_KEY_PATTERN.test(key) ? "[Redacted]" : scrubValue(entry, seen);
    }
    return scrubbed;
  }
  return value;
}

/**
 * Removes sensitive fields (authorization/cookies, and anything named like
 * phone/token/secret/password/email) from request data, headers, extras,
 * contexts and user data before an event leaves the process.
 */
export function scrubSentryEvent<EventType extends ScrubbableEvent>(event: EventType): EventType {
  const seen = new WeakSet<object>();
  if (event.request !== undefined) {
    event.request = {
      ...event.request,
      data: event.request.data === undefined ? undefined : scrubValue(event.request.data, seen),
      headers:
        event.request.headers === undefined
          ? undefined
          : (scrubValue(event.request.headers, seen) as Record<string, string>),
    };
  }
  if (event.extra !== undefined) {
    event.extra = scrubValue(event.extra, seen) as Record<string, unknown>;
  }
  if (event.contexts !== undefined) {
    event.contexts = scrubValue(event.contexts, seen) as Record<string, Record<string, unknown>>;
  }
  if (event.user !== undefined && event.user !== null) {
    event.user = scrubValue(event.user, seen) as Record<string, unknown>;
  }
  return event;
}

/** Initializes Sentry only when a DSN is configured; a no-op otherwise. */
export function initSentry(config: WorkerEnv): boolean {
  const dsn = config.SENTRY_DSN_WORKER?.trim();
  if (dsn === undefined || dsn === "") {
    return false;
  }
  Sentry.init({
    dsn,
    environment: config.APP_ENV,
    release: config.GIT_SHA,
    tracesSampleRate: 0,
    beforeSend: (event) => scrubSentryEvent(event as unknown as ScrubbableEvent) as typeof event,
  });
  Sentry.setTag("service", "worker");
  Sentry.setTag("environment", config.APP_ENV);
  Sentry.setTag("release", config.GIT_SHA);
  return true;
}

export function captureWorkerException(error: unknown): void {
  if (error instanceof Error) {
    Sentry.captureException(error);
  }
}
