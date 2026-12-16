import type { Job } from "bullmq";

export interface PingJobData {
  [key: string]: unknown;
}

export interface PingJobResult {
  pong: true;
  at: string;
}

export interface PingLoggerLike {
  info: (object: Record<string, unknown>, message?: string) => void;
}

export const DEBUG_ERROR_JOB_NAME = "debug-error";

export function createPingProcessor(logger: PingLoggerLike) {
  return async (job: Job<PingJobData, PingJobResult>): Promise<PingJobResult> => {
    const at = new Date().toISOString();
    logger.info(
      {
        queue: job.queueName,
        jobId: job.id,
        jobName: job.name,
        attemptsMade: job.attemptsMade,
      },
      "ping job received",
    );
    return { pong: true, at };
  };
}

/**
 * Dispatches system-queue jobs. The `debug-error` job throws a test error
 * for Sentry verification, but only when debug is enabled (local/staging);
 * otherwise it is ignored and completes harmlessly.
 */
export function createSystemProcessor(logger: PingLoggerLike, options: { debugEnabled: boolean }) {
  const processPing = createPingProcessor(logger);
  return async (job: Job<PingJobData, PingJobResult>): Promise<PingJobResult> => {
    if (job.name === DEBUG_ERROR_JOB_NAME) {
      if (!options.debugEnabled) {
        logger.info(
          { queue: job.queueName, jobId: job.id, jobName: job.name },
          "debug-error job ignored (disabled outside local/staging)",
        );
        return { pong: true, at: new Date().toISOString() };
      }
      throw new Error("Sentry debug error (worker)");
    }
    return processPing(job);
  };
}
