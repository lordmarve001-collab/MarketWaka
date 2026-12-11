export const DATABASE_CLIENT = "DATABASE_CLIENT";
export const REDIS_CLIENT = "REDIS_CLIENT";

export interface DatabaseClientLike {
  $queryRaw: (strings: TemplateStringsArray, ...values: readonly unknown[]) => Promise<unknown>;
  $disconnect: () => Promise<void>;
}

export interface RedisClientLike {
  ping: () => Promise<unknown>;
  quit: () => Promise<unknown>;
  disconnect: () => void;
}
