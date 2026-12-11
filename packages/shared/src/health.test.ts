import { describe, expect, it } from "vitest";

import { HealthResponseSchema, ReadyResponseSchema } from "./health.js";

describe("HealthResponseSchema", () => {
  it("accepts a minimal valid response", () => {
    expect(HealthResponseSchema.parse({ status: "ok" })).toEqual({ status: "ok" });
  });

  it("accepts a full valid response", () => {
    expect(
      HealthResponseSchema.parse({
        status: "ok",
        timestamp: "2026-12-11T12:00:00.000Z",
        uptimeSeconds: 42.5,
        version: "0.1.0",
      }),
    ).toEqual({
      status: "ok",
      timestamp: "2026-12-11T12:00:00.000Z",
      uptimeSeconds: 42.5,
      version: "0.1.0",
    });
  });

  it("rejects a non-ok status", () => {
    expect(HealthResponseSchema.safeParse({ status: "ready" }).success).toBe(false);
  });

  it("rejects a negative uptime and a malformed timestamp", () => {
    expect(HealthResponseSchema.safeParse({ status: "ok", uptimeSeconds: -1 }).success).toBe(false);
    expect(HealthResponseSchema.safeParse({ status: "ok", timestamp: "not-a-date" }).success).toBe(
      false,
    );
  });
});

describe("ReadyResponseSchema", () => {
  it("accepts a minimal valid response", () => {
    expect(ReadyResponseSchema.parse({ status: "ready" })).toEqual({ status: "ready" });
  });

  it("accepts a full valid response with checks", () => {
    expect(
      ReadyResponseSchema.parse({
        status: "not_ready",
        timestamp: "2026-12-11T12:00:00+01:00",
        checks: {
          database: { status: "up", latencyMs: 3 },
          redis: { status: "down", message: "connection refused" },
        },
      }),
    ).toEqual({
      status: "not_ready",
      timestamp: "2026-12-11T12:00:00+01:00",
      checks: {
        database: { status: "up", latencyMs: 3 },
        redis: { status: "down", message: "connection refused" },
      },
    });
  });

  it("rejects an unknown readiness status", () => {
    expect(ReadyResponseSchema.safeParse({ status: "ok" }).success).toBe(false);
  });

  it("rejects a check with an unknown status or negative latency", () => {
    expect(
      ReadyResponseSchema.safeParse({
        status: "ready",
        checks: { database: { status: "degraded" } },
      }).success,
    ).toBe(false);
    expect(
      ReadyResponseSchema.safeParse({
        status: "ready",
        checks: { database: { status: "up", latencyMs: -1 } },
      }).success,
    ).toBe(false);
  });
});
