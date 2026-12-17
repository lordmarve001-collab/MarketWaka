// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { GET } from "./route";

describe("GET /api/debug/sentry-error", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns 404 when APP_ENV is production", async () => {
    vi.stubEnv("APP_ENV", "production");

    const response = GET();
    expect(response.status).toBe(404);

    const body = (await response.json()) as {
      error: { code: string; request_id: string };
    };
    expect(body.error.code).toBe("NOT_FOUND");
    expect(body.error.request_id).toBeDefined();
  });

  it("throws the test error when APP_ENV is local", () => {
    vi.stubEnv("APP_ENV", "local");

    expect(() => GET()).toThrow("Sentry debug error (web)");
  });
});
