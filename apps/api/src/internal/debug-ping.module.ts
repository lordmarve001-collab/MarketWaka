import { Module } from "@nestjs/common";

import { SystemQueueService } from "../queues/system.queue";

import { DebugPingController } from "./debug-ping.controller";

@Module({
  controllers: [DebugPingController],
  providers: [SystemQueueService],
})
export class DebugPingModule {}
