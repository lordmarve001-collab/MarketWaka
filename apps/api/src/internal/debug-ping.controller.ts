import { Controller, HttpCode, HttpStatus, Inject, NotFoundException, Post } from "@nestjs/common";
import { ApiOperation, ApiResponse, ApiTags } from "@nestjs/swagger";

import { API_ENV } from "../config/config.module";
import type { ApiEnv } from "../config/env.schema";
import { SystemQueueService } from "../queues/system.queue";

@ApiTags("internal")
@Controller("internal/debug")
export class DebugPingController {
  constructor(
    private readonly systemQueue: SystemQueueService,
    @Inject(API_ENV) private readonly config: ApiEnv,
  ) {}

  @Post("ping")
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: "Enqueue a system ping job (local only)" })
  @ApiResponse({ status: 200, description: "Ping processed by the worker" })
  @ApiResponse({ status: 404, description: "Disabled outside local" })
  async ping(): Promise<{ jobId: string; pong: true; at: string }> {
    if (this.config.APP_ENV !== "local") {
      throw new NotFoundException("Not Found");
    }
    const { jobId, result } = await this.systemQueue.enqueuePing();
    return { jobId, pong: true, at: result.at };
  }
}
