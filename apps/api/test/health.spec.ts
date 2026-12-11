import { HealthResponseSchema, ReadyResponseSchema } from "@marketwaka/shared";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";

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

    const parsed = HealthResponseSchema.parse(response.body);
    expect(parsed.status).toBe("ok");
    expect(parsed.timestamp).toBeDefined();
    expect(parsed.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(response.headers["x-request-id"]).toBeDefined();
  });

  it("GET /ready returns 200 ready with postgres and redis up", async () => {
    const response = await request(app.getHttpServer()).get("/ready").expect(200);

    const parsed = ReadyResponseSchema.parse(response.body);
    expect(parsed.status).toBe("ready");
    expect(parsed.checks?.["postgres"]?.status).toBe("up");
    expect(parsed.checks?.["redis"]?.status).toBe("up");
  });
});
