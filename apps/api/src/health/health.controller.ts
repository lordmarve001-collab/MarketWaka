import process from "node:process";

import type { LivenessResponse, ReadinessResponse } from "@marketwaka/shared";
import { Controller, Get, HttpException, Inject, Res } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";
import { HealthCheckService } from "@nestjs/terminus";
import type { Response } from "express";

import { API_ENV } from "../config/config.module";
import type { ApiEnv } from "../config/env.schema";

import { PostgresHealthIndicator } from "./postgres.health-indicator";
import { RedisHealthIndicator } from "./redis.health-indicator";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

const CHECK_NAMES = [
  ["database", "postgres"],
  ["redis", "redis"],
] as const;

function toReadinessChecks(details: unknown): ReadinessResponse["checks"] {
  const checks: ReadinessResponse["checks"] = {};
  for (const [name, key] of CHECK_NAMES) {
    const value = isRecord(details) ? details[key] : undefined;
    checks[name] = isRecord(value) && value["status"] === "up" ? "ok" : "fail";
  }
  return checks;
}

@ApiTags("health")
@Controller()
export class HealthController {
  constructor(
    private readonly healthCheckService: HealthCheckService,
    private readonly postgres: PostgresHealthIndicator,
    private readonly redis: RedisHealthIndicator,
    @Inject(API_ENV) private readonly config: ApiEnv,
  ) {}

  @Get("health")
  @ApiOperation({ summary: "Liveness probe (no dependencies)" })
  @ApiResponse({ status: 200, description: "Process is up" })
  async liveness(): Promise<LivenessResponse> {
    await this.healthCheckService.check([]);
    return {
      status: "ok",
      service: "api",
      version: this.config.GIT_SHA,
      uptime_s: Math.round(process.uptime()),
    };
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe (database and Redis)" })
  @ApiResponse({ status: 200, description: "All dependencies available" })
  @ApiResponse({ status: 503, description: "A dependency is unavailable" })
  async readiness(@Res({ passthrough: true }) response: Response): Promise<ReadinessResponse> {
    try {
      const result = await this.healthCheckService.check([
        () => this.postgres.check("postgres"),
        () => this.redis.check("redis"),
      ]);
      const checks = toReadinessChecks(result.details);
      if (result.status === "ok" || result.status === "degraded") {
        response.status(200);
        return { status: "ok", checks };
      }
      response.status(503);
      return { status: "degraded", checks };
    } catch (error: unknown) {
      // Terminus throws ServiceUnavailableException carrying the full
      // result (including per-dependency details) when a check is down.
      let details: unknown;
      if (error instanceof HttpException) {
        const body: unknown = error.getResponse();
        if (isRecord(body)) {
          details = body["details"];
        }
      }
      response.status(503);
      return { status: "degraded", checks: toReadinessChecks(details) };
    }
  }
}
