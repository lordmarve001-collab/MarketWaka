import { Writable } from "node:stream";

import pino from "pino";

import { loadConfig } from "../src/config/config.module";
import { buildLoggerParams } from "../src/observability/logger.module";

describe("logger redaction", () => {
  it("redacts authorization, cookie and token/secret/password-like fields", async () => {
    const config = loadConfig({
      APP_ENV: "staging",
      NODE_ENV: "test",
      LOG_LEVEL: "info",
      GIT_SHA: "test",
      WEB_URL: "http://localhost:3000",
      API_URL: "http://localhost:4000",
      DATABASE_URL: "postgresql://marketwaka:marketwaka@localhost:5432/marketwaka",
      REDIS_URL: "redis://localhost:6379",
      S3_ENDPOINT: "http://localhost:9000",
      S3_REGION: "us-east-1",
      S3_BUCKET: "marketwaka-dev",
      S3_ACCESS_KEY: "minioadmin",
      S3_SECRET_KEY: "minioadmin",
      SMTP_HOST: "localhost",
      INTERNAL_AI_URL: "http://localhost:8000",
      INTERNAL_AI_TOKEN: "change-me-local-only",
    });
    const params = buildLoggerParams(config);
    const candidate: unknown = params.pinoHttp;
    if (
      typeof candidate !== "object" ||
      candidate === null ||
      Array.isArray(candidate) ||
      "write" in candidate
    ) {
      throw new Error("expected pino options object");
    }
    const options = candidate as pino.LoggerOptions;

    const chunks: string[] = [];
    const stream = new Writable({
      write(chunk: Buffer, _encoding: BufferEncoding, callback: () => void) {
        chunks.push(chunk.toString());
        callback();
      },
    });
    const logger = pino(options, stream);
    logger.info(
      {
        req: {
          headers: {
            authorization: "Bearer topsecret",
            cookie: "session=topsecret",
            "x-refresh-token": "refreshsecret",
          },
        },
        password: "topsecret",
        nested: { token: "nestedsecret" },
      },
      "probe",
    );
    await new Promise<void>((resolve) => {
      stream.end(() => {
        resolve();
      });
    });

    const output = chunks.join("");
    expect(output).toContain("[Redacted]");
    expect(output).not.toContain("topsecret");
    expect(output).not.toContain("refreshsecret");
    expect(output).not.toContain("nestedsecret");
  });
});
