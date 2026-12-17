import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";

import { REDIS_CLIENT, type RedisClientLike } from "./health.tokens";

const CHECK_TIMEOUT_MS = 5000;

async function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(`health check timed out after ${ms}ms`)), ms);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

@Injectable()
export class RedisHealthIndicator implements OnModuleDestroy {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @Inject(REDIS_CLIENT)
    private readonly redis: RedisClientLike,
  ) {}

  async check(key = "redis") {
    const startedAt = Date.now();
    try {
      await withTimeout(this.redis.ping(), CHECK_TIMEOUT_MS);
      return this.healthIndicatorService.check(key).up({ latencyMs: Date.now() - startedAt });
    } catch (error) {
      return this.healthIndicatorService.check(key).down({
        latencyMs: Date.now() - startedAt,
        message: `Redis check failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.redis.quit();
    } catch {
      this.redis.disconnect();
    }
  }
}
