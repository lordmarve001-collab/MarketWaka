import { ReadinessResponseSchema } from "@marketwaka/shared";
import request from "supertest";

import { DATABASE_CLIENT, REDIS_CLIENT } from "../src/health/health.tokens";

import { pollReady } from "./ready-helper";
import { createTestApp } from "./test-app";

describe("GET /ready with a dependency unreachable", () => {
  it("returns 503 degraded with database: fail when the database is unreachable", async () => {
    const app = await createTestApp({}, (builder) =>
      builder.overrideProvider(DATABASE_CLIENT).useValue({
        $queryRaw: async (): Promise<never> => {
          throw new Error("connect ECONNREFUSED");
        },
        $disconnect: async (): Promise<void> => undefined,
      }),
    );
    try {
      const { status, body } = await pollReady(app, (ready) => ready.checks["redis"] === "ok");

      expect(status).toBe(503);
      const parsed = ReadinessResponseSchema.parse(body);
      expect(parsed.status).toBe("degraded");
      expect(parsed.checks["database"]).toBe("fail");
      expect(parsed.checks["redis"]).toBe("ok");

      await request(app.getHttpServer()).get("/health").expect(200);
    } finally {
      await app.close();
    }
  });

  it("returns 503 degraded with redis: fail when redis is unreachable", async () => {
    const app = await createTestApp({}, (builder) =>
      builder.overrideProvider(REDIS_CLIENT).useValue({
        ping: async (): Promise<never> => {
          throw new Error("Connection is closed");
        },
        quit: async (): Promise<void> => undefined,
        disconnect: (): void => undefined,
      }),
    );
    try {
      const { status, body } = await pollReady(app, (ready) => ready.checks["database"] === "ok");

      expect(status).toBe(503);
      const parsed = ReadinessResponseSchema.parse(body);
      expect(parsed.status).toBe("degraded");
      expect(parsed.checks["database"]).toBe("ok");
      expect(parsed.checks["redis"]).toBe("fail");
    } finally {
      await app.close();
    }
  });
});
