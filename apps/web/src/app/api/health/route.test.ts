// @vitest-environment node
import { LivenessResponseSchema } from "@marketwaka/shared";
import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns the documented liveness shape", async () => {
    const response = GET();
    expect(response.status).toBe(200);

    const body: unknown = await response.json();
    const parsed = LivenessResponseSchema.parse(body);
    expect(parsed.status).toBe("ok");
    expect(parsed.service).toBe("web");
    expect(parsed.version).toBe("local");
    expect(parsed.uptime_s).toBeGreaterThanOrEqual(0);
  });
});
