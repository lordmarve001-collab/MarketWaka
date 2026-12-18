import { randomUUID } from "node:crypto";
import process from "node:process";

import { Queue, QueueEvents } from "bullmq";
import { Redis } from "ioredis";

import type { Logger } from "../src/observability/logger.js";
import type { PingJobResult } from "../src/queues/system/ping.processor.js";
import {
  createSystemWorker,
  PING_JOB_NAME,
  SYSTEM_DEFAULT_JOB_OPTIONS,
  SYSTEM_QUEUE_NAME,
} from "../src/queues/system/system.worker.js";

const REDIS_URL = process.env.REDIS_URL ?? "redis://localhost:6379";

describe("system queue (local Redis)", () => {
  it("processes a ping job added to the queue", async () => {
    const infoCalls: Array<{
      object: Record<string, unknown>;
      message: string | undefined;
    }> = [];
    const logger = {
      info: (object: Record<string, unknown>, message?: string): void => {
        infoCalls.push({ object, message });
      },
      error: (): void => undefined,
    } as unknown as Logger;

    const createConnection = (): Redis => {
      const connection = new Redis(REDIS_URL, {
        maxRetriesPerRequest: null,
      });
      connection.on("error", () => undefined);
      return connection;
    };

    const workerConnection = createConnection();
    const producerConnection = createConnection();
    const queueEventsConnection = producerConnection.duplicate();

    // Isolated queue so a separately running worker on the real system
    // queue cannot claim the test job first.
    const queueName = `${SYSTEM_QUEUE_NAME}-test-${randomUUID()}`;
    const worker = createSystemWorker({
      connection: workerConnection,
      logger,
      queueName,
    });
    const queue = new Queue(queueName, {
      connection: producerConnection,
      defaultJobOptions: SYSTEM_DEFAULT_JOB_OPTIONS,
    });
    const queueEvents = new QueueEvents<PingJobResult>(queueName, {
      connection: queueEventsConnection,
    });

    try {
      expect(SYSTEM_DEFAULT_JOB_OPTIONS.attempts).toBe(3);
      expect(SYSTEM_DEFAULT_JOB_OPTIONS.backoff).toEqual({
        type: "exponential",
        delay: 1000,
      });

      await queueEvents.waitUntilReady();
      const job = await queue.add(PING_JOB_NAME, {}, SYSTEM_DEFAULT_JOB_OPTIONS);
      const result = await job.waitUntilFinished(queueEvents, 20_000);

      expect(result.pong).toBe(true);
      expect(Number.isNaN(Date.parse(result.at))).toBe(false);
      expect(infoCalls.some((call) => call.message === "ping job received")).toBe(true);
    } finally {
      await Promise.allSettled([worker.close()]);
      await Promise.allSettled([
        queue.obliterate({ force: true }),
        queue.close(),
        queueEvents.close(),
      ]);
      workerConnection.disconnect();
      producerConnection.disconnect();
      queueEventsConnection.disconnect();
    }
  }, 60_000);
});
