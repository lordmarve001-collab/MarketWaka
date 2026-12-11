import process from "node:process";

import { parseEnv } from "@marketwaka/shared";
import { Global, Module } from "@nestjs/common";

import { envSchema, type ApiEnv } from "./env.schema";

export const API_ENV = "API_ENV";

function loadLocalEnvFiles(): void {
  for (const path of [".env", "../../.env"]) {
    try {
      process.loadEnvFile(path);
    } catch {
      // Candidate files are optional; validation below fails clearly when a
      // required variable is still missing afterwards.
    }
  }
}

/**
 * Validates process env (after loading local .env files) against the env
 * contract. Throws a readable aggregated error on the first invalid boot,
 * so the process exits immediately with a clear message.
 */
export function loadConfig(source?: Readonly<Record<string, string | undefined>>): ApiEnv {
  if (source !== undefined) {
    return parseEnv(envSchema, source);
  }
  loadLocalEnvFiles();
  return parseEnv(envSchema, process.env);
}

@Global()
@Module({
  providers: [{ provide: API_ENV, useFactory: (): ApiEnv => loadConfig() }],
  exports: [API_ENV],
})
export class ConfigModule {}
