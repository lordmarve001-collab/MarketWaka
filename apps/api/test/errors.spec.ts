import { ErrorResponseSchema } from "@marketwaka/shared";
import { BadRequestException, type ArgumentsHost } from "@nestjs/common";
import request from "supertest";

import { HttpExceptionFilter } from "../src/common/filters/http-exception.filter";

import { createTestApp } from "./test-app";

describe("error shape and request id", () => {
  let app: Awaited<ReturnType<typeof createTestApp>>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("unknown routes return NOT_FOUND with the request id in body and header", async () => {
    const response = await request(app.getHttpServer()).get("/does-not-exist").expect(404);

    const parsed = ErrorResponseSchema.parse(response.body);
    expect(parsed.error.code).toBe("NOT_FOUND");
    expect(parsed.error.details).toEqual([]);
    expect(response.headers["x-request-id"]).toBe(parsed.error.request_id);
    expect(JSON.stringify(response.body)).not.toContain("stack");
  });

  it("round-trips an inbound x-request-id", async () => {
    const health = await request(app.getHttpServer())
      .get("/health")
      .set("x-request-id", "test-request-123")
      .expect(200);
    expect(health.headers["x-request-id"]).toBe("test-request-123");

    const missing = await request(app.getHttpServer())
      .get("/missing")
      .set("x-request-id", "test-request-123")
      .expect(404);
    expect(missing.body.error.request_id).toBe("test-request-123");
    expect(missing.headers["x-request-id"]).toBe("test-request-123");
  });

  it("restricts CORS to WEB_URL", async () => {
    const allowed = await request(app.getHttpServer())
      .get("/health")
      .set("Origin", "http://localhost:3000")
      .expect(200);
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:3000");

    const denied = await request(app.getHttpServer())
      .get("/health")
      .set("Origin", "https://evil.example")
      .expect(200);
    // The cors middleware always sends the configured origin; a browser
    // blocks the response when it does not match the request Origin.
    expect(denied.headers["access-control-allow-origin"]).not.toBe("https://evil.example");
  });

  it("serves Swagger UI at /docs when APP_ENV=local", async () => {
    const response = await request(app.getHttpServer()).get("/docs").expect(200);
    expect(response.text).toContain("Swagger UI");
  });

  it("does not serve Swagger UI when APP_ENV=production", async () => {
    const prodApp = await createTestApp({ APP_ENV: "production" });
    try {
      const response = await request(prodApp.getHttpServer()).get("/docs").expect(404);
      expect(response.body.error.code).toBe("NOT_FOUND");
    } finally {
      await prodApp.close();
    }
  });
});

describe("HttpExceptionFilter (unit)", () => {
  function createMockHost() {
    const json = jest.fn((_body: unknown): void => undefined);
    const status = jest.fn((_code: number) => ({ json }));
    const response = { status, json };
    const request = { id: "req-unit-1", headers: {} };
    const host = {
      switchToHttp: () => ({
        getResponse: () => response,
        getRequest: () => request,
      }),
    } as unknown as ArgumentsHost;
    return { host, status, json };
  }

  it("maps unknown errors to INTERNAL_ERROR without leaking internals", () => {
    const { host, status, json } = createMockHost();
    const filter = new HttpExceptionFilter();

    filter.catch(new Error("boom secret internals"), host);

    expect(status).toHaveBeenCalledWith(500);
    const body = json.mock.calls.at(0)?.at(0) as {
      error: { code: string; message: string; request_id: string; details: unknown[] };
    };
    expect(body.error.code).toBe("INTERNAL_ERROR");
    expect(body.error.message).toBe("Internal server error");
    expect(body.error.request_id).toBe("req-unit-1");
    expect(body.error.details).toEqual([]);
    expect(JSON.stringify(body)).not.toContain("boom");
  });

  it("maps a 400 HttpException to VALIDATION_FAILED", () => {
    const { host, status, json } = createMockHost();
    const filter = new HttpExceptionFilter();

    filter.catch(new BadRequestException("bad input"), host);

    expect(status).toHaveBeenCalledWith(400);
    const body = json.mock.calls.at(0)?.at(0) as {
      error: { code: string; message: string; request_id: string };
    };
    expect(body.error.code).toBe("VALIDATION_FAILED");
    expect(body.error.message).toBe("bad input");
    expect(body.error.request_id).toBe("req-unit-1");
  });
});
