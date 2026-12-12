import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import { Queue, QueueEvents, type JobsOptions } from "bullmq";
import Redis from "ioredis";

import { API_ENV } from "../config/config.module";
import type { ApiEnv } from "../config/env.schema";

export const SYSTEM_QUEUE_NAME = "system";
export const PING_JOB_NAME = "ping";

export interface PingJobResult {
  pong: true;
  at: string;
}

type PingJobData = Record<string, unknown>;

// Mirrors the worker's SYSTEM_DEFAULT_JOB_OPTIONS (queue name and defaults
// are the contract between API producer and worker consumer).
export const SYSTEM_DEFAULT_JOB_OPTIONS: Required<
  Pick<JobsOptions, "attempts" | "backoff" | "removeOnComplete" | "removeOnFail">
> = {
  attempts: 3,
  backoff: { type: "exponential", delay: 1000 },
  removeOnComplete: { count: 100, age: 24 * 60 * 60 },
  removeOnFail: { count: 100, age: 7 * 24 * 60 * 60 },
};

function isPingJobResult(value: unknown): value is PingJobResult {
  return (
    typeof value === "object" &&
    value !== null &&
    (value as { pong?: unknown }).pong === true &&
    typeof (value as { at?: unknown }).at === "string"
  );
}

interface SystemQueues {
  queue: Queue<PingJobData, PingJobResult>;
  queueEvents: QueueEvents<PingJobResult>;
}

/**
 * Lazily-created BullMQ producer for the system queue. Connections are only
 * opened on the first local debug ping, so non-local environments (where
 * the endpoint 404s) never open them.
 */
@Injectable()
export class SystemQueueService implements OnModuleDestroy {
  private queues: SystemQueues | undefined;
  private connection: Redis | undefined;
  private queueEventsConnection: Redis | undefined;

  constructor(@Inject(API_ENV) private readonly config: ApiEnv) {}

  private ensureQueues(): SystemQueues {
    if (this.queues !== undefined) {
      return this.queues;
    }

    const connection = new Redis(this.config.REDIS_URL, {
      maxRetriesPerRequest: null,
    });
    // Failures surface through enqueue/wait errors in request logs; this
    // listener only prevents unhandled connection error events.
    connection.on("error", () => undefined);
    const queueEventsConnection = connection.duplicate();
    queueEventsConnection.on("error", () => undefined);

    const queue = new Queue<PingJobData, PingJobResult>(SYSTEM_QUEUE_NAME, {
      connection,
      defaultJobOptions: SYSTEM_DEFAULT_JOB_OPTIONS,
    });
    const queueEvents = new QueueEvents<PingJobResult>(SYSTEM_QUEUE_NAME, {
      connection: queueEventsConnection,
    });

    this.connection = connection;
    this.queueEventsConnection = queueEventsConnection;
    this.queues = { queue, queueEvents };
    return this.queues;
  }

  async enqueuePing(): Promise<{ jobId: string; result: PingJobResult }> {
    const { queue, queueEvents } = this.ensureQueues();
    const job = await queue.add(PING_JOB_NAME, {}, SYSTEM_DEFAULT_JOB_OPTIONS);
    const result: unknown = await job.waitUntilFinished(queueEvents, 10_000);
    if (!isPingJobResult(result)) {
      throw new Error("unexpected ping job result");
    }
    return { jobId: String(job.id), result };
  }

  async onModuleDestroy(): Promise<void> {
    await Promise.allSettled([this.queues?.queue.close(), this.queues?.queueEvents.close()]);
    this.connection?.disconnect();
    this.queueEventsConnection?.disconnect();
    this.queues = undefined;
    this.connection = undefined;
    this.queueEventsConnection = undefined;
  }
}
