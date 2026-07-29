import { logger } from "./observability.js";

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

interface CacheAdapter {
  get<T>(key: string): Promise<T | undefined>;
  set<T>(key: string, value: T, ttlMs: number): Promise<void>;
  del(key: string): Promise<void>;
  clear(): Promise<void>;
  has(key: string): Promise<boolean>;
  size(): Promise<number>;
}

class InMemoryAdapter implements CacheAdapter {
  private store = new Map<string, CacheEntry<unknown>>();
  private cleanupInterval: ReturnType<typeof setInterval>;

  constructor(private defaultTtlMs: number) {
    this.cleanupInterval = setInterval(() => this.evictExpired(), 60_000);
    this.cleanupInterval.unref();
  }

  private evictExpired(): void {
    const now = Date.now();
    for (const [key, entry] of this.store) {
      if (entry.expiresAt <= now) this.store.delete(key);
    }
  }

  async get<T>(key: string): Promise<T | undefined> {
    const entry = this.store.get(key);
    if (!entry) return undefined;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return undefined;
    }
    return entry.value as T;
  }

  async set<T>(key: string, value: T, ttlMs: number): Promise<void> {
    this.store.set(key, { value, expiresAt: Date.now() + ttlMs });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async clear(): Promise<void> {
    this.store.clear();
  }

  async has(key: string): Promise<boolean> {
    const entry = this.store.get(key);
    if (!entry) return false;
    if (entry.expiresAt <= Date.now()) {
      this.store.delete(key);
      return false;
    }
    return true;
  }

  async size(): Promise<number> {
    this.evictExpired();
    return this.store.size;
  }

  destroy(): void {
    clearInterval(this.cleanupInterval);
    this.store.clear();
  }
}

class RedisAdapter implements CacheAdapter {
  private client: import("redis").RedisClientType | null = null;
  private connected = false;

  constructor(private url: string, private defaultTtlMs: number) {}

  private async getClient(): Promise<import("redis").RedisClientType> {
    if (this.client && this.connected) return this.client;
    const { createClient } = await import("redis");
    this.client = createClient({ url: this.url }) as import("redis").RedisClientType;
    this.client.on("error", (err) => {
      this.connected = false;
      logger.error({ err }, "redis connection error");
    });
    await this.client.connect();
    this.connected = true;
    return this.client;
  }

  async get<T>(key: string): Promise<T | undefined> {
    try {
      const client = await this.getClient();
      const raw = await client.get(key);
      if (raw === null) return undefined;
      return JSON.parse(raw) as T;
    } catch (err) {
      logger.warn({ err, key }, "redis get failed, falling back");
      return undefined;
    }
  }

  async set<T>(key: string, value: T, ttlMs: number): Promise<void> {
    try {
      const client = await this.getClient();
      await client.setEx(key, Math.ceil(ttlMs / 1000), JSON.stringify(value));
    } catch (err) {
      logger.warn({ err, key }, "redis set failed");
    }
  }

  async del(key: string): Promise<void> {
    try {
      const client = await this.getClient();
      await client.del(key);
    } catch (err) {
      logger.warn({ err, key }, "redis del failed");
    }
  }

  async clear(): Promise<void> {
    try {
      const client = await this.getClient();
      await client.flushAll();
    } catch (err) {
      logger.warn({ err }, "redis flushAll failed");
    }
  }

  async has(key: string): Promise<boolean> {
    try {
      const client = await this.getClient();
      const exists = await client.exists(key);
      return exists === 1;
    } catch {
      return false;
    }
  }

  async size(): Promise<number> {
    try {
      const client = await this.getClient();
      return await client.dbSize();
    } catch {
      return 0;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try { await this.client.quit(); } catch { /* ignore */ }
      this.connected = false;
    }
  }
}

export type CacheBackendType = "memory" | "redis";

let adapter: CacheAdapter | null = null;

function getAdapter(): CacheAdapter {
  if (adapter) return adapter;

  const redisUrl = process.env.REDIS_URL;
  const defaultTtl = parseInt(process.env.CACHE_DEFAULT_TTL_MS ?? "300_000", 10);

  if (redisUrl) {
    try {
      adapter = new RedisAdapter(redisUrl, defaultTtl);
      logger.info({ redisUrl: redisUrl.replace(/\/\/.*@/, "//***@") }, "cache backend: redis");
    } catch {
      adapter = new InMemoryAdapter(defaultTtl);
      logger.warn("redis init failed, cache backend: memory (fallback)");
    }
  } else {
    adapter = new InMemoryAdapter(defaultTtl);
    logger.info("cache backend: memory");
  }

  return adapter;
}

export async function cacheGet<T>(key: string): Promise<T | undefined> {
  return getAdapter().get<T>(key);
}

export async function cacheSet<T>(key: string, value: T, ttlMs?: number): Promise<void> {
  const defaultTtl = parseInt(process.env.CACHE_DEFAULT_TTL_MS ?? "300_000", 10);
  return getAdapter().set(key, value, ttlMs ?? defaultTtl);
}

export async function cacheDel(key: string): Promise<void> {
  return getAdapter().del(key);
}

export async function cacheClear(): Promise<void> {
  return getAdapter().clear();
}

export async function cacheHas(key: string): Promise<boolean> {
  return getAdapter().has(key);
}

export async function cacheSize(): Promise<number> {
  return getAdapter().size();
}

export async function cacheBackend(): Promise<CacheBackendType> {
  const a = getAdapter();
  return a instanceof RedisAdapter ? "redis" : "memory";
}

export function resetCacheAdapter(): void {
  if (adapter instanceof InMemoryAdapter) adapter.destroy();
  if (adapter instanceof RedisAdapter) adapter.disconnect();
  adapter = null;
}
