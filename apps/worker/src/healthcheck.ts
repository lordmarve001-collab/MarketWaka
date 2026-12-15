import process from "node:process";

import { Redis } from "ioredis";

const redisUrl = process.env.REDIS_URL;
if (redisUrl === undefined) {
  process.stderr.write("REDIS_URL is not set\n");
  process.exit(1);
}

const redis = new Redis(redisUrl, {
  maxRetriesPerRequest: 1,
  connectTimeout: 2000,
});

try {
  await redis.ping();
  await redis.quit();
} catch {
  redis.disconnect();
  process.exit(1);
}
