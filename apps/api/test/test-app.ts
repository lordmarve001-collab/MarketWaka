import process from "node:process";

import type { INestApplication } from "@nestjs/common";
import { Test, type TestingModuleBuilder } from "@nestjs/testing";

import { AppModule } from "../src/app.module";
import { configureApplication } from "../src/bootstrap";

const DEFAULT_ENV: Record<string, string> = {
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
  SENTRY_DSN_API: "",
};

function ensureEnv(overrides: Record<string, string>): void {
  // Local .env files (when present) win over the spec defaults below, so a
  // developer machine with a remapped Postgres port still runs the suite.
  for (const path of [".env", "../../.env"]) {
    try {
      process.loadEnvFile(path);
    } catch {
      // Optional candidate files.
    }
  }
  for (const [key, value] of Object.entries(DEFAULT_ENV)) {
    // Tests must be deterministic regardless of ambient developer env beyond
    // the connection URLs, which local .env files may legitimately remap.
    if (key === "DATABASE_URL" || key === "REDIS_URL") {
      if (process.env[key] === undefined) {
        process.env[key] = value;
      }
    } else {
      process.env[key] = value;
    }
  }
  for (const [key, value] of Object.entries(overrides)) {
    process.env[key] = value;
  }
}

export async function createTestApp(
  envOverrides: Record<string, string> = {},
  customize?: (builder: TestingModuleBuilder) => TestingModuleBuilder,
): Promise<INestApplication> {
  ensureEnv(envOverrides);
  let builder = Test.createTestingModule({ imports: [AppModule] });
  if (customize !== undefined) {
    builder = customize(builder);
  }
  const moduleRef = await builder.compile();
  const app = moduleRef.createNestApplication();
  configureApplication(app);
  await app.init();
  return app;
}
