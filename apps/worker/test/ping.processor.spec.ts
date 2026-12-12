import type { Job } from "bullmq";

import {
  createPingProcessor,
  type PingJobData,
  type PingJobResult,
} from "../src/queues/system/ping.processor.js";

describe("ping processor", () => {
  it("returns { pong: true, at: ISO date } and logs the job", async () => {
    const info = jest.fn((_object: Record<string, unknown>, _message?: string): void => undefined);
    const processor = createPingProcessor({ info });
    const job = {
      id: "42",
      queueName: "system",
      name: "ping",
      attemptsMade: 0,
    } as unknown as Job<PingJobData, PingJobResult>;

    const before = Date.now();
    const result = await processor(job);
    const after = Date.now();

    expect(result.pong).toBe(true);
    const at = Date.parse(result.at);
    expect(Number.isNaN(at)).toBe(false);
    expect(at).toBeGreaterThanOrEqual(before);
    expect(at).toBeLessThanOrEqual(after);
    expect(info).toHaveBeenCalledTimes(1);
    expect(info).toHaveBeenCalledWith(
      expect.objectContaining({ queue: "system", jobId: "42" }),
      "ping job received",
    );
  });
});
