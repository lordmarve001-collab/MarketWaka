import process from "node:process";

import { Redis } from "ioredis";

import { loadConfig } from "./config.js";
import { buildLogger } from "./observability/logger.js";
import { captureWorkerException, initSentry } from "./observability/sentry.js";
import { createSystemWorker } from "./queues/system/system.worker.js";

async function main(): Promise<void> {
  const config = loadConfig();
  initSentry(config);
  const logger = buildLogger(config);

  const connection = new Redis(config.REDIS_URL, {
    maxRetriesPerRequest: null,
  });
  connection.on("error", (error: Error) => {
    logger.error({ err: error }, "redis connection error");
  });

  const worker = createSystemWorker({
    connection,
    logger,
    debugEnabled: config.APP_ENV === "local" || config.APP_ENV === "staging",
  });
  logger.info(
    { queue: "system", env: config.APP_ENV, gitSha: config.GIT_SHA },
    "system worker started",
  );

  let shuttingDown = false;
  const shutdown = async (signal: string): Promise<void> => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    logger.info({ signal }, "graceful shutdown started");

    // Worker.close() waits for the active job to finish, then closes the
    // worker's connections. Our Redis client is closed explicitly after.
    await worker.close();
    try {
      await connection.quit();
    } catch {
      connection.disconnect();
    }
    logger.info({ signal }, "graceful shutdown complete");
  };

  process.once("SIGTERM", () => {
    void shutdown("SIGTERM");
  });
  process.once("SIGINT", () => {
    void shutdown("SIGINT");
  });
}

main().catch((error: unknown) => {
  captureWorkerException(error);
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Failed to start worker: ${message}\n`);
  process.exit(1);
});
