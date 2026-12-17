import process from "node:process";

import { LivenessResponseSchema } from "@marketwaka/shared";
import { NextResponse } from "next/server";

export function GET(): NextResponse {
  const body = LivenessResponseSchema.parse({
    status: "ok",
    service: "web",
    version: process.env.GIT_SHA ?? "local",
    uptime_s: Math.round(process.uptime()),
  });

  return NextResponse.json(body);
}
