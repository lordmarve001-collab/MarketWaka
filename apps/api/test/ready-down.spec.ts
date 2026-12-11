import { ReadyResponseSchema } from "@marketwaka/shared";
import request from "supertest";

import { DATABASE_CLIENT, REDIS_CLIENT } from "../src/health/health.tokens";

import { createTestApp } from "./test-app";

describe("GET /ready with a dependency unreachable", () => {
  it("returns 503 not_ready when the database is unreachable", async () => {
    const app = await createTestApp({}, (builder) =>
      builder.overrideProvider(DATABASE_CLIENT).useValue({
        $queryRaw: async (): Promise<never> => {
          throw new Error("connect ECONNREFUSED");
        },
        $disconnect: async (): Promise<void> => undefined,
      }),
    );
    try {
      const response = await request(app.getHttpServer()).get("/ready").expect(503);

      const parsed = ReadyResponseSchema.parse(response.body);
      expect(parsed.status).toBe("not_ready");
      expect(parsed.checks?.["postgres"]?.status).toBe("down");
      expect(parsed.checks?.["redis"]?.status).toBe("up");

      await request(app.getHttpServer()).get("/health").expect(200);
    } finally {
      await app.close();
    }
  });

  it("returns 503 not_ready when redis is unreachable", async () => {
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
      const response = await request(app.getHttpServer()).get("/ready").expect(503);

      const parsed = ReadyResponseSchema.parse(response.body);
      expect(parsed.status).toBe("not_ready");
      expect(parsed.checks?.["postgres"]?.status).toBe("up");
      expect(parsed.checks?.["redis"]?.status).toBe("down");
    } finally {
      await app.close();
    }
  });
});
