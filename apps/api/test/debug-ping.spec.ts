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
    expect(response.headers["x-request-id"]).toBe(response.body.error.requestId);
  });
});
