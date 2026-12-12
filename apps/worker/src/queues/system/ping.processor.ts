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
