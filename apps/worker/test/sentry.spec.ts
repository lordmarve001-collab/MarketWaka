import type { Job } from "bullmq";

import { loadConfig } from "../src/config.js";
import {
  captureWorkerException,
  initSentry,
  scrubSentryEvent,
} from "../src/observability/sentry.js";
import {
  createSystemProcessor,
  type PingJobData,
  type PingJobResult,
} from "../src/queues/system/ping.processor.js";

function validEnv(): Record<string, string> {
  return {
    APP_ENV: "local",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    GIT_SHA: "test",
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
    SENTRY_DSN_WORKER: "",
  };
}

function fakeJob(name: string): Job<PingJobData, PingJobResult> {
  return {
    id: "99",
    queueName: "system",
    name,
    attemptsMade: 0,
  } as unknown as Job<PingJobData, PingJobResult>;
}

describe("Sentry scrubbing", () => {
  it("redacts sensitive fields in body, headers, extras and user", () => {
    const scrubbed = scrubSentryEvent({
      request: {
        data: { contactPhone: "+2348012345678", note: "keep" },
        headers: { authorization: "Bearer secret", "x-custom": "keep" },
      },
      extra: { accessToken: "secret-token", label: "keep" },
      user: { email: "person@example.com", id: "7" },
    });

    expect(scrubbed.request?.data).toEqual({
      contactPhone: "[Redacted]",
      note: "keep",
    });
    expect(scrubbed.request?.headers).toEqual({
      authorization: "[Redacted]",
      "x-custom": "keep",
    });
    expect(scrubbed.extra).toEqual({
      accessToken: "[Redacted]",
      label: "keep",
    });
    expect(scrubbed.user).toEqual({ email: "[Redacted]", id: "7" });
    expect(JSON.stringify(scrubbed)).not.toContain("secret-token");
  });
});

describe("Sentry initialization", () => {
  it("is disabled and does not throw when the DSN is empty", () => {
    expect(initSentry(loadConfig(validEnv()))).toBe(false);
    expect(() => captureWorkerException(new Error("boom"))).not.toThrow();
  });
});

describe("debug-error job", () => {
  const logger = { info: jest.fn() };

  it("throws the test error when debug is enabled", async () => {
    const processor = createSystemProcessor(logger, { debugEnabled: true });
    await expect(processor(fakeJob("debug-error"))).rejects.toThrow("Sentry debug error (worker)");
  });

  it("ignores the debug job when debug is disabled", async () => {
    const processor = createSystemProcessor(logger, { debugEnabled: false });
    const result = await processor(fakeJob("debug-error"));
    expect(result.pong).toBe(true);
  });

  it("still processes ping jobs when debug is disabled", async () => {
    const processor = createSystemProcessor(logger, { debugEnabled: false });
    const result = await processor(fakeJob("ping"));
    expect(result.pong).toBe(true);
    expect(Number.isNaN(Date.parse(result.at))).toBe(false);
  });
});
