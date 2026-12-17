#!/usr/bin/env node
// Full local verification: lint, typecheck, test (all packages + the Python
// service), build, db:deploy against a throwaway database, and a smoke test
// that starts the stack, checks the health endpoints, then tears it down.
// Exits non-zero on the first failing stage and prints one summary line per
// stage.
import { spawnSync } from "node:child_process";
import { copyFileSync, existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const compose = "docker compose -f infra/compose/docker-compose.yml";

class StageError extends Error {}

function shell(command, { env = {}, quiet = false } = {}) {
  const result = spawnSync(command, {
    shell: true,
    cwd: root,
    env: { ...process.env, ...env },
    stdio: quiet ? "pipe" : "inherit",
    encoding: "utf8",
  });
  const code = result.status ?? 1;
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  return { code, output };
}

function runStage(name, command, options) {
  const startedAt = Date.now();
  const { code } = shell(command, options);
  const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
  const status = code === 0 ? "PASS" : `FAIL (exit ${code})`;
  process.stdout.write(`[verify] ${name.padEnd(22)} ${status} in ${seconds}s\n`);
  if (code !== 0) {
    throw new StageError(`${name} failed with exit code ${code}`);
  }
}

function ensureEnvFile() {
  const envPath = join(root, ".env");
  if (!existsSync(envPath)) {
    copyFileSync(join(root, ".env.example"), envPath);
    process.stdout.write("[verify] created .env from .env.example\n");
  }
  return envPath;
}

function readDatabaseUrl(envPath) {
  const content = readFileSync(envPath, "utf8");
  const match = /^DATABASE_URL=(.+)$/m.exec(content);
  if (match?.[1] === undefined) {
    throw new StageError("DATABASE_URL is not set in .env");
  }
  return match[1].trim().replace(/^["']|["']$/g, "");
}

async function checkEndpoint(label, url, predicate) {
  const deadline = Date.now() + 60_000;
  let lastError = "no attempt";
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url);
      const body = await response.json();
      if (response.ok && predicate(body)) {
        process.stdout.write(`[verify]   ${label}: ${response.status} OK\n`);
        return;
      }
      lastError = `status ${response.status} body ${JSON.stringify(body)}`;
    } catch (error) {
      lastError = error instanceof Error ? error.message : String(error);
    }
    await new Promise((resolve) => setTimeout(resolve, 2000));
  }
  throw new StageError(`${label} check failed: ${lastError}`);
}

async function main() {
  const envPath = ensureEnvFile();

  runStage("lint", "pnpm lint");
  runStage("typecheck", "pnpm typecheck");

  runStage("infra:up", "pnpm infra:up");
  runStage("test", "pnpm test");
  runStage("build", "pnpm build");

  // db:deploy against a throwaway database created in the local PostgreSQL.
  const baseUrl = readDatabaseUrl(envPath);
  const verifyDbName = `marketwaka_verify_${Date.now()}`;
  const throwawayUrl = new URL(baseUrl);
  throwawayUrl.pathname = `/${verifyDbName}`;
  const user = decodeURIComponent(throwawayUrl.username);
  const startedAt = Date.now();
  try {
    const create = shell(`${compose} exec -T postgres createdb -U ${user} ${verifyDbName}`, {
      quiet: true,
    });
    if (create.code !== 0) {
      throw new StageError(`createdb failed: ${create.output.trim()}`);
    }
    runStage("db:deploy (throwaway)", "pnpm db:deploy", {
      env: { DATABASE_URL: throwawayUrl.toString() },
    });
  } catch (error) {
    if (error instanceof StageError) {
      const seconds = ((Date.now() - startedAt) / 1000).toFixed(1);
      if (!error.message.startsWith("db:deploy")) {
        process.stdout.write(`[verify] db:deploy (throwaway) FAIL in ${seconds}s\n`);
      }
    }
    throw error;
  } finally {
    shell(`${compose} exec -T postgres dropdb --if-exists -U ${user} ${verifyDbName}`, {
      quiet: true,
    });
  }

  // Smoke: start the stack, check web/api/ai health plus api readiness, then
  // tear it down again (volumes are kept).
  const smokeStartedAt = Date.now();
  try {
    // COMPOSE_BAKE=false keeps Compose on the sequential per-service builder,
    // matching stack:up's design (parallel bake is unreliable on some hosts).
    runStage("stack:up", "pnpm stack:up", { env: { COMPOSE_BAKE: "false" } });
    await checkEndpoint(
      "web /api/health",
      "http://localhost:3000/api/health",
      (body) => body.status === "ok" && body.service === "web",
    );
    await checkEndpoint(
      "api /health",
      "http://localhost:4000/health",
      (body) => body.status === "ok" && body.service === "api",
    );
    await checkEndpoint(
      "api /ready",
      "http://localhost:4000/ready",
      (body) =>
        body.status === "ok" && body.checks?.database === "ok" && body.checks?.redis === "ok",
    );
    await checkEndpoint(
      "ai /health",
      "http://localhost:8000/health",
      (body) => body.status === "ok" && body.service === "ai",
    );
    const seconds = ((Date.now() - smokeStartedAt) / 1000).toFixed(1);
    process.stdout.write(`[verify] smoke                  PASS in ${seconds}s\n`);
  } finally {
    const teardown = shell(`${compose} --profile app down`, { quiet: true });
    process.stdout.write(
      `[verify] smoke teardown        ${teardown.code === 0 ? "PASS" : `FAIL (exit ${teardown.code})`}\n`,
    );
  }

  process.stdout.write("[verify] all stages passed\n");
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stdout.write(`[verify] FAILED: ${message}\n`);
  process.exit(1);
});
