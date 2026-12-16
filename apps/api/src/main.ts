import "reflect-metadata";

import process from "node:process";

import { NestFactory } from "@nestjs/core";
import { Logger } from "nestjs-pino";

import { AppModule } from "./app.module";
import { configureApplication } from "./bootstrap";
import { loadConfig } from "./config/config.module";
import { captureApiException, initSentry } from "./observability/sentry";

async function bootstrap(): Promise<void> {
  initSentry(loadConfig());
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  const logger = app.get(Logger);
  app.useLogger(logger);

  const config = configureApplication(app);
  await app.listen(config.API_PORT);
  logger.log(`API listening on port ${config.API_PORT} (${config.APP_ENV})`);
}

bootstrap().catch((error: unknown) => {
  captureApiException(error);
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Failed to start API: ${message}\n`);
  process.exit(1);
});
