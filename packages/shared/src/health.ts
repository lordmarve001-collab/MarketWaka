import { z } from "zod";

/**
 * Liveness response (GET /health on api and ai, GET /api/health on web):
 * the process is up. `service` names the service, `version` is GIT_SHA and
 * `uptime_s` the process uptime in seconds.
 */
export const LivenessResponseSchema = z.object({
  status: z.literal("ok"),
  service: z.string().min(1),
  version: z.string().min(1),
  uptime_s: z.number().nonnegative(),
});

export type LivenessResponse = z.infer<typeof LivenessResponseSchema>;

export const ReadinessCheckStatusSchema = z.enum(["ok", "fail"]);

export type ReadinessCheckStatus = z.infer<typeof ReadinessCheckStatusSchema>;

/**
 * Readiness response (GET /ready on api): `status` is "ok" only when every
 * dependency check is "ok"; otherwise "degraded" (served with HTTP 503) and
 * the failing checks are marked "fail".
 */
export const ReadinessResponseSchema = z.object({
  status: z.enum(["ok", "degraded"]),
  checks: z.record(z.string(), ReadinessCheckStatusSchema),
});

export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;
