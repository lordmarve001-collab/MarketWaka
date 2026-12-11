import { z } from "zod";

/**
 * Liveness response: the process is up. Only `status` is required so partial
 * responses from minimal probes remain valid; detail fields are additive.
 */
export const HealthResponseSchema = z.object({
  status: z.literal("ok"),
  timestamp: z.iso.datetime({ offset: true }).optional(),
  uptimeSeconds: z.number().nonnegative().optional(),
  version: z.string().min(1).optional(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadinessCheckSchema = z.object({
  status: z.enum(["up", "down"]),
  latencyMs: z.number().nonnegative().optional(),
  message: z.string().optional(),
});

export type ReadinessCheck = z.infer<typeof ReadinessCheckSchema>;

/**
 * Readiness response: whether the process can serve traffic. `status` is
 * `"ready"` only when every check that ran is `"up"`; `"not_ready"` otherwise.
 */
export const ReadyResponseSchema = z.object({
  status: z.enum(["ready", "not_ready"]),
  timestamp: z.iso.datetime({ offset: true }).optional(),
  checks: z.record(z.string(), ReadinessCheckSchema).optional(),
});

export type ReadyResponse = z.infer<typeof ReadyResponseSchema>;
