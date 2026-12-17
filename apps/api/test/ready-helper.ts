import type { ReadinessResponse } from "@marketwaka/shared";
import type { INestApplication } from "@nestjs/common";
import request from "supertest";

/**
 * Polls GET /ready until the predicate holds (or a timeout), so integration
 * assertions do not flake when a first database/redis connection is slow
 * under parallel test load.
 */
export async function pollReady(
  app: INestApplication,
  predicate: (body: ReadinessResponse) => boolean,
  timeoutMs = 20_000,
): Promise<{ status: number; body: ReadinessResponse }> {
  const deadline = Date.now() + timeoutMs;
  let last: { status: number; body: ReadinessResponse } = {
    status: 0,
    body: { status: "degraded", checks: {} },
  };
  while (Date.now() < deadline) {
    const response = await request(app.getHttpServer()).get("/ready");
    last = { status: response.status, body: response.body as ReadinessResponse };
    if (predicate(last.body)) {
      return last;
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return last;
}
