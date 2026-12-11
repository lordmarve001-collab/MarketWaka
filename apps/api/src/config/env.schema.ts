import { z } from "zod";

export const envSchema = z.object({
  APP_ENV: z.enum(["local", "staging", "production"]),
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  LOG_LEVEL: z.enum(["fatal", "error", "warn", "info", "debug", "trace", "silent"]).default("info"),
  GIT_SHA: z.string().min(1).default("local"),

  WEB_URL: z.url(),
  API_URL: z.url(),
  API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),

  DATABASE_URL: z.url(),
  REDIS_URL: z.url(),

  S3_ENDPOINT: z.url(),
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  S3_ACCESS_KEY: z.string().min(1),
  S3_SECRET_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("true")
    .transform((value) => value === "true"),

  SMTP_HOST: z.string().min(1),
  SMTP_PORT: z.coerce.number().int().min(1).max(65535).default(1025),

  INTERNAL_AI_URL: z.url(),
  INTERNAL_AI_TOKEN: z.string().min(1),

  SENTRY_DSN_API: z.union([z.literal(""), z.url()]).optional(),
});

export type ApiEnv = z.infer<typeof envSchema>;
