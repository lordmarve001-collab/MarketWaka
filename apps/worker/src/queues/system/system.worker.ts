import { Worker, type ConnectionOptions, type JobsOptions } from "bullmq";

import type { Logger } from "../../observability/logger.js";
import { captureWorkerException } from "../../observability/sentry.js";

import { createSystemProcessor, type PingJobData, type PingJobResult } from "./ping.processor.js";

export const SYSTEM_QUEUE_NAME = "system";
export const PING_JOB_NAME = "ping";

/**
 * Default job options for the system queue. Producers (the API helper and
 * tests) apply these when adding jobs; the worker also applies the same
 * retention settings when jobs finish.
 */
export const SYSTEM_REMOVE_ON_COMPLETE = { count: 100, age: 24 * 60 * 60 };
export const SYSTEM_REMOVE_ON_FAIL = { count: 100, age: 7 * 24 * 60 * 60 };

export const SYSTEM_DEFAULT_JOB_OPTIONS: JobsOptions = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
  removeOnComplete: SYSTEM_REMOVE_ON_COMPLETE,
  removeOnFail: SYSTEM_REMOVE_ON_FAIL,
};

export function createSystemWorker({
  connection,
  logger,
  queueName = SYSTEM_QUEUE_NAME,
  debugEnabled = false,
}: {
  connection: ConnectionOptions;
  logger: Logger;
  queueName?: string;
  debugEnabled?: boolean;
}): Worker<PingJobData, PingJobResult> {
  const worker = new Worker<PingJobData, PingJobResult>(
    queueName,
    createSystemProcessor(logger, { debugEnabled }),
    {
      connection,
      removeOnComplete: SYSTEM_REMOVE_ON_COMPLETE,
      removeOnFail: SYSTEM_REMOVE_ON_FAIL,
    },
  );

  worker.on("completed", (job, result) => {
    logger.info({ queue: queueName, jobId: job.id, result }, "ping job completed");
  });
  worker.on("failed", (job, error) => {
    captureWorkerException(error);
    logger.error(
      {
        queue: queueName,
        jobId: job?.id,
        err: error,
        attemptsMade: job?.attemptsMade,
      },
      "ping job failed",
    );
  });
  worker.on("error", (error) => {
    logger.error({ err: error }, "system worker error");
  });

  return worker;
}
