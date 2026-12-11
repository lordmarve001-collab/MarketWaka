import { randomUUID } from "node:crypto";

import type { Params } from "nestjs-pino";

import type { ApiEnv } from "../config/env.schema";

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
  "req.headers.authorization",
  "req.headers.cookie",
  "res.headers.set-cookie",
  ...SENSITIVE_FIELD_NAMES.flatMap((field) => [
    field,
    `*.${field}`,
    `*.*.${field}`,
    `req.body.${field}`,
    `req.body.*.${field}`,
  ]),
];

const SENSITIVE_HEADER_PATTERN =
  /token|secret|password|passphrase|api[-_]?key|authorization|cookie/i;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function redactHeaders(headers: unknown): unknown {
  if (!isRecord(headers)) {
    return headers;
  }
  const redacted: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(headers)) {
    redacted[name] = SENSITIVE_HEADER_PATTERN.test(name) ? "[Redacted]" : value;
  }
  return redacted;
}

function serializeRequest(value: unknown): unknown {
  if (!isRecord(value)) {
    return value;
  }
  const socket = isRecord(value["socket"]) ? value["socket"] : undefined;
  return {
    method: value["method"],
    url: value["url"],
    version: value["httpVersion"],
    headers: redactHeaders(value["headers"]),
    remoteAddress: value["remoteAddress"] ?? socket?.["remoteAddress"],
    remotePort: value["remotePort"] ?? socket?.["remotePort"],
  };
}

function serializeResponse(value: unknown): unknown {
  if (!isRecord(value)) {
    return value;
  }
  let headers: unknown = value["headers"];
  const getHeaders = value["getHeaders"];
  if (typeof getHeaders === "function") {
    try {
      headers = (getHeaders as () => unknown).call(value);
    } catch {
      // Keep the plain headers property fallback.
    }
  }
  return {
    statusCode: value["statusCode"],
    headers: redactHeaders(headers),
  };
}

function resolveRequestId(headers: Record<string, string | string[] | undefined>): string {
  const header = headers["x-request-id"];
  const inbound = Array.isArray(header) ? header.at(0) : header;
  if (inbound !== undefined && inbound.trim().length > 0 && inbound.length <= 200) {
    return inbound.trim();
  }
  return randomUUID();
}

/**
 * Pino options for nestjs-pino: JSON logs in staging/production, pretty logs
 * in local (never under test), request ids honoured/echoed, and secrets
 * redacted by name pattern.
 */
export function buildLoggerParams(config: ApiEnv): Params {
  const usePretty = config.APP_ENV === "local" && config.NODE_ENV !== "test";

  return {
    pinoHttp: {
      level: config.LOG_LEVEL,
      genReqId: (req, res) => {
        const requestId = resolveRequestId(req.headers);
        res.setHeader("x-request-id", requestId);
        return requestId;
      },
      autoLogging: {
        ignore: (req) => req.url === "/health" || req.url === "/ready",
      },
      redact: {
        paths: REDACT_PATHS,
        censor: "[Redacted]",
      },
      serializers: {
        req: serializeRequest,
        res: serializeResponse,
      },
      ...(usePretty
        ? {
            transport: {
              target: "pino-pretty",
              options: { colorize: true, ignore: "pid,hostname" },
            },
          }
        : {}),
    },
  };
}
