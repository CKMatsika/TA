import prisma from "./database.js";
import { logger } from "./observability.js";
import { cacheBackend, cacheSize } from "./cache.js";

export interface CheckResult {
  status: string;
  latencyMs?: number;
  message?: string;
}

export interface HealthStatus {
  status: "pass" | "warn" | "fail";
  version: string;
  timestamp: string;
  checks: Record<string, CheckResult>;
}

const APP_VERSION = process.env.APP_VERSION ?? "0.1.0";

async function checkDatabase(): Promise<CheckResult> {
  const start = Date.now();
  try {
    await prisma.$queryRaw`SELECT 1`;
    return { status: "pass", latencyMs: Date.now() - start };
  } catch (err) {
    return { status: "fail", latencyMs: Date.now() - start, message: (err as Error).message };
  }
}

async function checkAiProvider(): Promise<CheckResult> {
  try {
    const providerType = process.env.AI_PROVIDER ?? "mock";
    if (providerType === "mock") {
      return { status: "pass", message: "mock provider (no real check)" };
    }
    const { defaultRegistry } = await import("./ai/provider-registry.js");
    const provider = defaultRegistry.getProvider(providerType);
    if (!provider) return { status: "fail", message: `provider ${providerType} not registered` };
    if (typeof (provider as any).validate === "function") {
      const start = Date.now();
      await (provider as any).validate();
      return { status: "pass", latencyMs: Date.now() - start };
    }
    return { status: "pass", message: "provider has no validate method" };
  } catch {
    return { status: "warn", message: "AI provider check skipped" };
  }
}

async function checkStorage(): Promise<CheckResult> {
  const storageDir = process.env.STORAGE_DIR ?? "./storage";
  try {
    const fs = await import("fs/promises");
    await fs.access(storageDir);
    return { status: "pass" };
  } catch {
    return { status: "fail", message: `storage directory ${storageDir} not accessible` };
  }
}

async function checkCache(): Promise<CheckResult> {
  try {
    const backend = await cacheBackend();
    const count = await cacheSize();
    return { status: "pass", message: `backend: ${backend}, keys: ${count}` };
  } catch (err) {
    return { status: "fail", message: (err as Error).message };
  }
}

export async function getHealth(): Promise<HealthStatus> {
  const db = await checkDatabase();
  const ai = await checkAiProvider();
  const storage = await checkStorage();
  const cache = await checkCache();

  const allChecks = { database: db, aiProvider: ai, storage, cache };
  const anyFail = Object.values(allChecks).some((c) => c.status === "fail");
  const anyWarn = Object.values(allChecks).some((c) => c.status === "warn");

  const status: HealthStatus["status"] = anyFail ? "fail" : anyWarn ? "warn" : "pass";

  if (status === "fail") {
    logger.error({ checks: allChecks }, "health check failed");
  }

  return {
    status,
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
    checks: allChecks,
  };
}

export async function getReadiness(): Promise<HealthStatus> {
  const db = await checkDatabase();
  const overall: HealthStatus["status"] = db.status === "fail" ? "fail" : "pass";
  return {
    status: overall,
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
    checks: { database: db },
  };
}

export function getLiveness(): HealthStatus {
  return {
    status: "pass",
    version: APP_VERSION,
    timestamp: new Date().toISOString(),
    checks: { process: { status: "pass" } },
  };
}
