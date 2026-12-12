import pino from "pino";

import type { WorkerEnv } from "../config.js";

const SENSITIVE_FIELD_NAMES = [
  "token",
  "accessToken",
  "refreshToken",
  "apiToken",
  "authToken",
  "idToken",
  "sessionToken",
  "secret",
  "clientSecret",
  "apiSecret",
  "password",
  "passphrase",
  "apiKey",
  "apikey",
] as const;

const REDACT_PATHS: string[] = [
  "authorization",
  "cookie",
  "*.authorization",
  "*.cookie",
  ...SENSITIVE_FIELD_NAMES.flatMap((field) => [field, `*.${field}`, `*.*.${field}`]),
];

export type Logger = pino.Logger;

/**
 * Pino logger matching the API approach: JSON in staging/production,
 * pretty in local (never under test), secrets redacted by field name.
 */
export function buildLogger(config: WorkerEnv): Logger {
  const usePretty = config.APP_ENV === "local" && config.NODE_ENV !== "test";

  return pino({
    level: config.LOG_LEVEL,
    base: { service: "@marketwaka/worker" },
    redact: {
      paths: REDACT_PATHS,
      censor: "[Redacted]",
    },
    ...(usePretty
      ? {
          transport: {
            target: "pino-pretty",
            options: { colorize: true, ignore: "pid,hostname" },
          },
        }
      : {}),
  });
}
