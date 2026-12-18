import { describe, expect, it } from "vitest";

import { ErrorResponseSchema } from "./errors.js";
import { LivenessResponseSchema, ReadinessResponseSchema } from "./health.js";

describe("LivenessResponseSchema", () => {
  it("accepts the documented shape", () => {
    expect(
      LivenessResponseSchema.parse({
        status: "ok",
        service: "api",
        version: "abc1234",
        uptime_s: 123,
      }),
    ).toEqual({
      status: "ok",
      service: "api",
      version: "abc1234",
      uptime_s: 123,
    });
  });

  it("rejects a non-ok status, missing service and negative uptime", () => {
    expect(
      LivenessResponseSchema.safeParse({
        status: "degraded",
        service: "api",
        version: "x",
        uptime_s: 1,
      }).success,
    ).toBe(false);
    expect(
      LivenessResponseSchema.safeParse({ status: "ok", version: "x", uptime_s: 1 }).success,
    ).toBe(false);
    expect(
      LivenessResponseSchema.safeParse({ status: "ok", service: "api", version: "x", uptime_s: -1 })
        .success,
    ).toBe(false);
  });
});

describe("ReadinessResponseSchema", () => {
  it("accepts ok and degraded responses", () => {
    expect(
      ReadinessResponseSchema.parse({
        status: "ok",
        checks: { database: "ok", redis: "ok" },
      }),
    ).toEqual({ status: "ok", checks: { database: "ok", redis: "ok" } });

    expect(
      ReadinessResponseSchema.parse({
        status: "degraded",
        checks: { database: "fail", redis: "ok" },
      }).status,
    ).toBe("degraded");
  });

  it("rejects unknown statuses and check values", () => {
    expect(
      ReadinessResponseSchema.safeParse({
        status: "ready",
        checks: { database: "ok" },
      }).success,
    ).toBe(false);
    expect(
      ReadinessResponseSchema.safeParse({
        status: "ok",
        checks: { database: "up" },
      }).success,
    ).toBe(false);
  });
});

describe("ErrorResponseSchema", () => {
  it("accepts the documented error shape and defaults details", () => {
    expect(
      ErrorResponseSchema.parse({
        error: {
          code: "VALIDATION_FAILED",
          message: "Human-readable summary",
          request_id: "8f1c",
        },
      }),
    ).toEqual({
      error: {
        code: "VALIDATION_FAILED",
        message: "Human-readable summary",
        request_id: "8f1c",
        details: [],
      },
    });
  });

  it("rejects codes outside the stable set", () => {
    expect(
      ErrorResponseSchema.safeParse({
        error: { code: "UNAUTHORIZED", message: "x", request_id: "1" },
      }).success,
    ).toBe(false);
  });

  it("accepts every stable error code", () => {
    for (const code of [
      "VALIDATION_FAILED",
      "UNAUTHENTICATED",
      "FORBIDDEN",
      "NOT_FOUND",
      "CONFLICT",
      "RATE_LIMITED",
      "INTERNAL_ERROR",
      "DEPENDENCY_UNAVAILABLE",
    ] as const) {
      expect(
        ErrorResponseSchema.safeParse({
          error: { code, message: "x", request_id: "1", details: [] },
        }).success,
      ).toBe(true);
    }
  });
});
