import { Module } from "@nestjs/common";
import { LoggerModule } from "nestjs-pino";

import { API_ENV, ConfigModule } from "./config/config.module";
import type { ApiEnv } from "./config/env.schema";
import { HealthModule } from "./health/health.module";
import { buildLoggerParams } from "./observability/logger.module";

@Module({
  imports: [
    ConfigModule,
    LoggerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [API_ENV],
      useFactory: (config: ApiEnv) => buildLoggerParams(config),
    }),
    HealthModule,
  ],
})
export class AppModule {}
