// @vitest-environment node
import { HealthResponseSchema } from "@marketwaka/shared";
import { describe, expect, it } from "vitest";

import { GET } from "./route";

describe("GET /api/health", () => {
  it("returns the documented health shape", async () => {
    const response = GET();
    expect(response.status).toBe(200);

    const body: unknown = await response.json();
    const parsed = HealthResponseSchema.parse(body);
    expect(parsed.status).toBe("ok");
    expect(parsed.timestamp).toBeDefined();
  });
});
