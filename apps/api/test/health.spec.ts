import { LivenessResponseSchema, ReadinessResponseSchema } from "@marketwaka/shared";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";

import { pollReady } from "./ready-helper";
import { createTestApp } from "./test-app";

describe("health endpoints (infrastructure up)", () => {
  let app: INestApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("GET /health returns the documented liveness shape", async () => {
    const response = await request(app.getHttpServer()).get("/health").expect(200);

    const parsed = LivenessResponseSchema.parse(response.body);
    expect(parsed.status).toBe("ok");
    expect(parsed.service).toBe("api");
    expect(parsed.version).toBe("test");
    expect(parsed.uptime_s).toBeGreaterThanOrEqual(0);
    expect(response.headers["x-request-id"]).toBeDefined();
  });

  it("GET /ready returns 200 ok with database and redis available", async () => {
    const { status, body } = await pollReady(app, (ready) => ready.status === "ok");

    expect(status).toBe(200);
    const parsed = ReadinessResponseSchema.parse(body);
    expect(parsed.status).toBe("ok");
    expect(parsed.checks["database"]).toBe("ok");
    expect(parsed.checks["redis"]).toBe("ok");
  });
});
