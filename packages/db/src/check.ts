import process from "node:process";

const REQUIRED_EXTENSIONS = ["pgcrypto", "citext"] as const;

function loadLocalEnvFiles(): void {
  if (process.env.DATABASE_URL !== undefined) {
    return;
  }
  for (const path of [".env", "../../.env", "prisma/.env"]) {
    try {
      process.loadEnvFile(path);
    } catch {
      // Missing candidate files are fine; a later query will fail clearly
      // if DATABASE_URL is still unset.
    }
    if (process.env.DATABASE_URL !== undefined) {
      return;
    }
  }
}

async function main(): Promise<void> {
  loadLocalEnvFiles();

  // Import after env loading so the singleton picks up DATABASE_URL.
  const { prisma } = await import("./index.js");

  try {
    const oneRows = await prisma.$queryRaw<{ value: number }[]>`
      SELECT 1 AS value
    `;
    const first = oneRows.at(0);
    if (first === undefined || first.value !== 1) {
      throw new Error("SELECT 1 did not return 1");
    }
    process.stdout.write("SELECT 1: ok\n");

    const versionRows = await prisma.$queryRaw<{ version: string }[]>`
      SELECT version() AS version
    `;
    const versionRow = versionRows.at(0);
    if (versionRow === undefined) {
      throw new Error("SELECT version() returned no rows");
    }
    process.stdout.write(`Postgres version: ${versionRow.version}\n`);

    const extensionRows = await prisma.$queryRaw<{ extname: string }[]>`
      SELECT extname FROM pg_extension WHERE extname IN ('pgcrypto', 'citext')
    `;
    const installed = new Set(extensionRows.map((row: { extname: string }) => row.extname));
    let missing = false;
    for (const name of REQUIRED_EXTENSIONS) {
      if (installed.has(name)) {
        process.stdout.write(`Extension ${name}: installed\n`);
      } else {
        missing = true;
        process.stdout.write(`Extension ${name}: MISSING\n`);
      }
    }
    if (missing) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  process.stderr.write(`db:check failed: ${message}\n`);
  process.exitCode = 1;
});
