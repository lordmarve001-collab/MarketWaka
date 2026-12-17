import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

export function GET(): NextResponse {
  const appEnv = process.env.APP_ENV;
  if (appEnv !== "local" && appEnv !== "staging") {
    return NextResponse.json(
      {
        error: {
          code: "NOT_FOUND",
          message: "Not Found",
          request_id: randomUUID(),
          details: [],
        },
      },
      { status: 404 },
    );
  }

  throw new Error("Sentry debug error (web)");
}
