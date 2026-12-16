import request from "supertest";

import { loadConfig } from "../src/config/config.module";
import { captureApiException, initSentry, scrubSentryEvent } from "../src/observability/sentry";

import { createTestApp } from "./test-app";

function validEnv(): Record<string, string> {
  return {
    APP_ENV: "local",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    GIT_SHA: "test",
    WEB_URL: "http://localhost:3000",
    API_URL: "http://localhost:4000",
    API_PORT: "4000",
    DATABASE_URL: "postgresql://marketwaka:marketwaka@localhost:5432/marketwaka",
    REDIS_URL: "redis://localhost:6379",
    S3_ENDPOINT: "http://localhost:9000",
    S3_REGION: "us-east-1",
    S3_BUCKET: "marketwaka-dev",
    S3_ACCESS_KEY: "minioadmin",
    S3_SECRET_KEY: "minioadmin",
    S3_FORCE_PATH_STYLE: "true",
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    INTERNAL_AI_URL: "http://localhost:8000",
    INTERNAL_AI_TOKEN: "change-me-local-only",
    SENTRY_DSN_API: "",
  };
}

describe("Sentry scrubbing", () => {
  it("redacts sensitive fields in body, headers, extras and user", () => {
    const event = {
      request: {
        data: {
          phoneNumber: "+2348012345678",
          amount: 12500,
          nested: { apiToken: "secret-token", note: "keep me" },
        },
        headers: {
          authorization: "Bearer secret",
          cookie: "session=secret",
          "x-custom": "keep",
        },
      },
      extra: { password: "hunter2", label: "keep" },
      user: { email: "person@example.com", id: "7" },
    };

    const scrubbed = scrubSentryEvent(event);

    expect(scrubbed.request?.data).toEqual({
      phoneNumber: "[Redacted]",
      amount: 12500,
      nested: { apiToken: "[Redacted]", note: "keep me" },
    });
    expect(scrubbed.request?.headers).toEqual({
      authorization: "[Redacted]",
      cookie: "[Redacted]",
      "x-custom": "keep",
    });
    expect(scrubbed.extra).toEqual({ password: "[Redacted]", label: "keep" });
    expect(scrubbed.user).toEqual({ email: "[Redacted]", id: "7" });
    expect(JSON.stringify(scrubbed)).not.toContain("secret-token");
    expect(JSON.stringify(scrubbed)).not.toContain("+2348012345678");
  });
});

describe("sentry debug route gate", () => {
  it("returns 404 when APP_ENV=production", async () => {
    const app = await createTestApp({ APP_ENV: "production" });
    try {
      const response = await request(app.getHttpServer())
        .post("/internal/debug/sentry-error")
        .expect(404);
      expect(response.body.error.code).toBe("NOT_FOUND");
    } finally {
      await app.close();
    }
  }, 30_000);
});

describe("Sentry initialization", () => {
  it("is disabled and does not throw when the DSN is empty", () => {
    const config = loadConfig(validEnv());
    expect(initSentry(config)).toBe(false);
    expect(() => captureApiException(new Error("boom"))).not.toThrow();
  });
});
