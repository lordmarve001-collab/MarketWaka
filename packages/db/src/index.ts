import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient | undefined;
};

// Reuse a single client across hot reloads in development; create a fresh
// one in production. Tests get no global cache: Jest resets the module
// registry per file but keeps globals, so a cached client disconnected by
// one test file would poison the next.
const nodeEnv = process.env.NODE_ENV;

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (nodeEnv !== "production" && nodeEnv !== "test") {
  globalForPrisma.prisma = prisma;
}

export default prisma;
