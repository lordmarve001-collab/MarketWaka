import { Inject, Injectable, OnModuleDestroy } from "@nestjs/common";
import { HealthIndicatorService } from "@nestjs/terminus";

import { DATABASE_CLIENT, type DatabaseClientLike } from "./health.tokens";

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
export class PostgresHealthIndicator implements OnModuleDestroy {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @Inject(DATABASE_CLIENT)
    private readonly database: DatabaseClientLike,
  ) {}

  async check(key = "postgres") {
    const startedAt = Date.now();
    try {
      await withTimeout(this.database.$queryRaw`SELECT 1`, CHECK_TIMEOUT_MS);
      return this.healthIndicatorService.check(key).up({ latencyMs: Date.now() - startedAt });
    } catch (error) {
      return this.healthIndicatorService.check(key).down({
        latencyMs: Date.now() - startedAt,
        message: `Postgres check failed: ${error instanceof Error ? error.message : String(error)}`,
      });
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      await this.database.$disconnect();
    } catch {
      // Disconnect failures during shutdown must not mask the shutdown.
    }
  }
}
