import prisma from "../database.js";
import type { SafeLogEntry } from "./types.js";

const costPerToken: Record<string, { input: number; output: number }> = {
  "deepseek-chat": { input: 0.0000005, output: 0.000002 },
  "gpt-4o-mini": { input: 0.00000015, output: 0.0000006 },
  "gemini-2.0-flash": { input: 0.0000001, output: 0.0000004 },
  "claude-3-haiku-20240307": { input: 0.00000025, output: 0.00000125 },
  "llama-3.3-70b-versatile": { input: 0.00000059, output: 0.00000079 },
  "mock-v1": { input: 0, output: 0 },
};

function estimateCost(
  provider: string,
  model: string,
  inputTokens: number,
  outputTokens: number
): number {
  const rates = costPerToken[model] ?? costPerToken[provider];
  if (!rates) return 0;
  return inputTokens * rates.input + outputTokens * rates.output;
}

function statusFromLog(log: SafeLogEntry): string {
  if (!log.success) return log.errorCode === "RATE_LIMITED" ? "timeout" : "error";
  return "success";
}

export async function recordAiUsage(logEntry: SafeLogEntry): Promise<void> {
  const cost = estimateCost(
    logEntry.provider,
    logEntry.model,
    logEntry.inputTokens,
    logEntry.outputTokens
  );

  try {
    await prisma.aIRequestLog.create({
      data: {
        traceId: logEntry.traceId,
        provider: logEntry.provider,
        model: logEntry.model,
        feature: logEntry.feature ?? "unknown",
        studentId: logEntry.studentId,
        inputTokens: logEntry.inputTokens,
        outputTokens: logEntry.outputTokens,
        estimatedCost: cost,
        durationMs: logEntry.durationMs,
        status: statusFromLog(logEntry),
        errorCode: logEntry.errorCode,
      },
    });
  } catch {
    // Log failure is non-critical
  }
}

export async function getDailyUsage(
  feature?: string,
  studentId?: string
): Promise<{
  totalTokens: number;
  totalCost: number;
  requestCount: number;
}> {
  const where: Record<string, unknown> = {};
  if (feature) where.feature = feature;
  if (studentId) where.studentId = studentId;

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  where.createdAt = { gte: today };

  const logs = await prisma.aIRequestLog.findMany({ where });
  const totalTokens = logs.reduce((s, l) => s + l.inputTokens + l.outputTokens, 0);
  const totalCost = logs.reduce((s, l) => s + Number(l.estimatedCost), 0);
  return { totalTokens, totalCost, requestCount: logs.length };
}

export async function getStudentUsageSummary(studentId: string) {
  const logs = await prisma.aIRequestLog.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayEnd = new Date(today.getTime() + 86400000);
  const todayLogs = logs.filter((l) => l.createdAt >= today && l.createdAt < todayEnd);

  const featureBreakdown: Record<string, { count: number; tokens: number; cost: number }> = {};
  for (const log of logs) {
    const f = log.feature ?? "unknown";
    if (!featureBreakdown[f]) featureBreakdown[f] = { count: 0, tokens: 0, cost: 0 };
    featureBreakdown[f].count++;
    featureBreakdown[f].tokens += log.inputTokens + log.outputTokens;
    featureBreakdown[f].cost += Number(log.estimatedCost);
  }

  return {
    totalRequests: logs.length,
    todayRequests: todayLogs.length,
    todayTokens: todayLogs.reduce((s, l) => s + l.inputTokens + l.outputTokens, 0),
    featureBreakdown,
    recentLogs: logs.slice(0, 20),
  };
}
