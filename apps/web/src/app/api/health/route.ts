import process from "node:process";

import { HealthResponseSchema } from "@marketwaka/shared";
import { NextResponse } from "next/server";

export function GET(): NextResponse {
  const body = HealthResponseSchema.parse({
    status: "ok",
    timestamp: new Date().toISOString(),
    uptimeSeconds: process.uptime(),
    version: process.env.GIT_SHA ?? "local",
  });

  return NextResponse.json(body);
}
