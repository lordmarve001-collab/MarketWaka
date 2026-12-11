import { loadConfig } from "../src/config/config.module";

function validEnv(): Record<string, string> {
  return {
    APP_ENV: "local",
    NODE_ENV: "test",
    LOG_LEVEL: "silent",
    GIT_SHA: "test",
    WEB_URL: "http://localhost:3000",
    API_URL: "http://localhost:4000",
    API_PORT: "4000",
    DATABASE_URL: "postgresql://marketwaka:marketwaka@localhost:5432/marketwaka",
    REDIS_URL: "redis://localhost:6379",
    S3_ENDPOINT: "http://localhost:9000",
    S3_REGION: "us-east-1",
    S3_BUCKET: "marketwaka-dev",
    S3_ACCESS_KEY: "minioadmin",
    S3_SECRET_KEY: "minioadmin",
    S3_FORCE_PATH_STYLE: "true",
    SMTP_HOST: "localhost",
    SMTP_PORT: "1025",
    INTERNAL_AI_URL: "http://localhost:8000",
    INTERNAL_AI_TOKEN: "change-me-local-only",
  };
}

describe("loadConfig", () => {
  it("parses and coerces a valid env", () => {
    const config = loadConfig(validEnv());
    expect(config.API_PORT).toBe(4000);
    expect(config.S3_FORCE_PATH_STYLE).toBe(true);
    expect(config.APP_ENV).toBe("local");
  });

  it("fails with a readable aggregated error when a required key is missing", () => {
    const env = validEnv();
    delete env["DATABASE_URL"];
    expect(() => loadConfig(env)).toThrow(/Invalid environment variables:[\s\S]*DATABASE_URL/);
  });

  it("aggregates multiple malformed values into one error", () => {
    let message = "";
    try {
      loadConfig({ ...validEnv(), APP_ENV: "dev", API_PORT: "not-a-number" });
    } catch (error) {
      message = error instanceof Error ? error.message : String(error);
    }
    expect(message).toContain("APP_ENV");
    expect(message).toContain("API_PORT");
    expect(message.split("\n").filter((line) => line.startsWith("- "))).toHaveLength(2);
  });
});
