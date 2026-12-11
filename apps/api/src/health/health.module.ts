import { prisma } from "@marketwaka/db";
import { Module } from "@nestjs/common";
import { TerminusModule } from "@nestjs/terminus";
import Redis from "ioredis";

import { API_ENV } from "../config/config.module";
import type { ApiEnv } from "../config/env.schema";

import { HealthController } from "./health.controller";
import { DATABASE_CLIENT, REDIS_CLIENT, type RedisClientLike } from "./health.tokens";
import { PostgresHealthIndicator } from "./postgres.health-indicator";
import { RedisHealthIndicator } from "./redis.health-indicator";

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    PostgresHealthIndicator,
    RedisHealthIndicator,
    {
      provide: DATABASE_CLIENT,
      useFactory: () => prisma,
    },
    {
      provide: REDIS_CLIENT,
      inject: [API_ENV],
      useFactory: (config: ApiEnv): RedisClientLike => {
        const client = new Redis(config.REDIS_URL, {
          maxRetriesPerRequest: 1,
          connectTimeout: 2000,
        });
        // Readiness checks surface Redis failures; without a listener the
        // client's connection error events would spam unhandled-error logs.
        client.on("error", () => undefined);
        return client;
      },
    },
  ],
})
export class HealthModule {}
