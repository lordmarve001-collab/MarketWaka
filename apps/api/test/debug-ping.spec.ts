import type { INestApplication } from "@nestjs/common";
import request from "supertest";

import { createTestApp } from "./test-app";

describe("POST /internal/debug/ping", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp({ APP_ENV: "staging" });
  });

  afterAll(async () => {
    await app.close();
  });

  it("returns 404 when APP_ENV is not local", async () => {
    const response = await request(app.getHttpServer()).post("/internal/debug/ping").expect(404);

    expect(response.body.error.code).toBe("NOT_FOUND");
    expect(response.headers["x-request-id"]).toBe(response.body.error.request_id);
  });

  it("enables the sentry debug route when APP_ENV=staging", async () => {
    const response = await request(app.getHttpServer())
      .post("/internal/debug/sentry-error")
      .expect(500);

    expect(response.body.error.code).toBe("INTERNAL_ERROR");
  });
});

describe("POST /internal/debug/sentry-error (local)", () => {
  it("throws a test error surfaced in the standard error shape", async () => {
    const app = await createTestApp();
    try {
      const response = await request(app.getHttpServer())
        .post("/internal/debug/sentry-error")
        .expect(500);

      expect(response.body.error.code).toBe("INTERNAL_ERROR");
      expect(response.body.error.message).toBe("Internal server error");
      expect(response.headers["x-request-id"]).toBe(response.body.error.request_id);
    } finally {
      await app.close();
    }
  });
});
