import { describe, expect, it } from "vitest";
import { z } from "zod";

import { parseEnv } from "./env.js";

const EnvSchema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]),
  API_PORT: z.coerce.number().int().positive(),
  SERVICE_NAME: z.string().min(1),
});

describe("parseEnv", () => {
  it("returns the parsed, coerced value for valid source", () => {
    const parsed = parseEnv(EnvSchema, {
      APP_ENV: "local",
      API_PORT: "4000",
      SERVICE_NAME: "api",
    });

    expect(parsed).toEqual({
      APP_ENV: "local",
      API_PORT: 4000,
      SERVICE_NAME: "api",
    });
  });

  it("throws a readable aggregated error when a required key is missing", () => {
    expect(() =>
      parseEnv(EnvSchema, {
        APP_ENV: "local",
        API_PORT: "4000",
      }),
    ).toThrowError(/Invalid environment variables/);

    expect(() =>
      parseEnv(EnvSchema, {
        APP_ENV: "local",
        API_PORT: "4000",
      }),
    ).toThrowError(/SERVICE_NAME/);
  });

  it("throws a readable aggregated error when values are malformed", () => {
    let message = "";
    try {
      parseEnv(EnvSchema, {
        APP_ENV: "dev",
        API_PORT: "not-a-number",
        SERVICE_NAME: "api",
      });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }

    expect(message).toContain("Invalid environment variables:");
    expect(message).toContain("APP_ENV");
    expect(message).toContain("API_PORT");
    // Aggregated: exactly one bullet per issue, not just the first failure.
    expect(message.split("\n").filter((line) => line.startsWith("- "))).toHaveLength(2);
  });
});
