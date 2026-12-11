import process from "node:process";

import type { HealthResponse, ReadyResponse } from "@marketwaka/shared";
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

function toReadinessChecks(details: unknown): ReadyResponse["checks"] {
  const checks: NonNullable<ReadyResponse["checks"]> = {};
  if (!isRecord(details)) {
    return checks;
  }
  for (const key of ["postgres", "redis"] as const) {
    const value = details[key];
    if (isRecord(value) && value["status"] === "up") {
      const latencyMs = value["latencyMs"];
      checks[key] = typeof latencyMs === "number" ? { status: "up", latencyMs } : { status: "up" };
    } else if (isRecord(value)) {
      const latencyMs = value["latencyMs"];
      const message = value["message"];
      checks[key] = {
        status: "down",
        ...(typeof latencyMs === "number" ? { latencyMs } : {}),
        ...(typeof message === "string" ? { message } : {}),
      };
    } else {
      checks[key] = { status: "down", message: "no result" };
    }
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
  async liveness(): Promise<HealthResponse> {
    await this.healthCheckService.check([]);
    return {
      status: "ok",
      timestamp: new Date().toISOString(),
      uptimeSeconds: process.uptime(),
      version: this.config.GIT_SHA,
    };
  }

  @Get("ready")
  @ApiOperation({ summary: "Readiness probe (PostgreSQL and Redis)" })
  @ApiResponse({ status: 200, description: "Ready to serve traffic" })
  @ApiResponse({ status: 503, description: "A dependency is unavailable" })
  async readiness(@Res({ passthrough: true }) response: Response): Promise<ReadyResponse> {
    const timestamp = new Date().toISOString();
    try {
      const result = await this.healthCheckService.check([
        () => this.postgres.check("postgres"),
        () => this.redis.check("redis"),
      ]);
      const checks = toReadinessChecks(result.details);
      if (result.status === "ok" || result.status === "degraded") {
        response.status(200);
        return { status: "ready", timestamp, checks };
      }
      response.status(503);
      return { status: "not_ready", timestamp, checks };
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
      return {
        status: "not_ready",
        timestamp,
        checks:
          details !== undefined
            ? toReadinessChecks(details)
            : {
                postgres: { status: "down", message: "Postgres check failed" },
                redis: { status: "down", message: "Redis check failed" },
              },
      };
    }
  }
}
