import prisma from "./database.js";

export async function getOrCreateLimit(params: {
  scope: string;
  scopeId?: string;
  feature: string;
  limitType: string;
  maxValue: number;
}) {
  const existing = await prisma.aIUsageLimit.findFirst({
    where: {
      scope: params.scope,
      scopeId: params.scopeId ?? null,
      feature: params.feature,
      limitType: params.limitType,
    },
  });

  if (existing) return existing;

  return prisma.aIUsageLimit.create({
    data: {
      scope: params.scope,
      scopeId: params.scopeId,
      feature: params.feature,
      limitType: params.limitType,
      maxValue: params.maxValue,
    },
  });
}

export async function checkAndEnforceLimit(params: {
  studentId?: string;
  householdId?: string;
  feature: string;
  inputTokens: number;
  outputTokens: number;
}): Promise<{ allowed: boolean; reason?: string; current: number; limit: number }> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const scopeChains: { scope: string; scopeId?: string }[] = [
    { scope: "global" },
  ];
  if (params.householdId) scopeChains.push({ scope: "household", scopeId: params.householdId });
  if (params.studentId) scopeChains.push({ scope: "student", scopeId: params.studentId });

  const totalTokens = params.inputTokens + params.outputTokens;

  for (const { scope, scopeId } of scopeChains) {
    const limits = await prisma.aIUsageLimit.findMany({
      where: {
        scope,
        scopeId: scopeId ?? null,
        feature: { in: [params.feature, "total"] },
      },
    });

    for (const limit of limits) {
      let currentValue = 0;

      if (limit.limitType === "daily_requests") {
        currentValue = await prisma.aIRequestLog.count({
          where: {
            feature: limit.feature === "total" ? undefined : params.feature,
            studentId: params.studentId,
            createdAt: { gte: today, lt: tomorrow },
          },
        });
      } else if (limit.limitType === "daily_tokens") {
        const logs = await prisma.aIRequestLog.findMany({
          where: {
            feature: limit.feature === "total" ? undefined : params.feature,
            studentId: params.studentId,
            createdAt: { gte: today, lt: tomorrow },
          },
        });
        currentValue = logs.reduce((s, l) => s + l.inputTokens + l.outputTokens, 0) + totalTokens;
      } else if (limit.limitType === "monthly_cost") {
        const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);
        const logs = await prisma.aIRequestLog.findMany({
          where: {
            feature: limit.feature === "total" ? undefined : params.feature,
            studentId: params.studentId,
            createdAt: { gte: monthStart },
          },
        });
        currentValue = logs.reduce((s, l) => s + Number(l.estimatedCost), 0);
      }

      if (currentValue >= limit.maxValue) {
        return {
          allowed: false,
          reason: `${scope} ${limit.limitType} limit of ${limit.maxValue} exceeded for ${limit.feature} (current: ${currentValue})`,
          current: currentValue,
          limit: limit.maxValue,
        };
      }
    }
  }

  return { allowed: true, current: 0, limit: 0 };
}

export async function getStudentLimits(studentId: string) {
  return prisma.aIUsageLimit.findMany({
    where: {
      OR: [
        { scope: "global" },
        { scope: "student", scopeId: studentId },
      ],
    },
  });
}

export async function setLimit(params: {
  scope: string;
  scopeId?: string;
  feature: string;
  limitType: string;
  maxValue: number;
  currentValue?: number;
}) {
  const existing = await prisma.aIUsageLimit.findFirst({
    where: {
      scope: params.scope,
      scopeId: params.scopeId ?? null,
      feature: params.feature,
      limitType: params.limitType,
    },
  });

  if (existing) {
    return prisma.aIUsageLimit.update({
      where: { id: existing.id },
      data: { maxValue: params.maxValue },
    });
  }

  return prisma.aIUsageLimit.create({
    data: {
      scope: params.scope,
      scopeId: params.scopeId,
      feature: params.feature,
      limitType: params.limitType,
      maxValue: params.maxValue,
      currentValue: params.currentValue ?? 0,
    },
  });
}

export async function aggregateUsageRecords() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const logs = await prisma.aIRequestLog.findMany({
    where: { createdAt: { gte: today, lt: tomorrow } },
  });

  const grouped = new Map<string, {
    requestCount: number;
    totalInputTokens: number;
    totalOutputTokens: number;
    estimatedCost: number;
  }>();

  for (const log of logs) {
    const key = `${log.userId ?? ""}|${log.studentId ?? "null"}|${log.householdId ?? ""}|${log.feature}|${log.provider}|${log.model}`;
    const existing = grouped.get(key) ?? {
      requestCount: 0, totalInputTokens: 0, totalOutputTokens: 0, estimatedCost: 0,
    };
    existing.requestCount++;
    existing.totalInputTokens += log.inputTokens;
    existing.totalOutputTokens += log.outputTokens;
    existing.estimatedCost += Number(log.estimatedCost);
    grouped.set(key, existing);
  }

  for (const [key, data] of grouped) {
    const [userId, studentId, householdId, feature, provider, model] = key.split("|");
    await prisma.aIUsageRecord.upsert({
      where: {
        date_userId_feature_provider_model: {
          date: today,
          userId: userId || "",
          feature,
          provider,
          model,
        },
      },
      create: {
        date: today,
        userId: userId || undefined,
        studentId: studentId === "null" ? undefined : studentId,
        householdId: householdId || undefined,
        feature,
        provider,
        model,
        requestCount: data.requestCount,
        totalInputTokens: data.totalInputTokens,
        totalOutputTokens: data.totalOutputTokens,
        estimatedCost: data.estimatedCost,
      },
      update: {
        requestCount: data.requestCount,
        totalInputTokens: data.totalInputTokens,
        totalOutputTokens: data.totalOutputTokens,
        estimatedCost: data.estimatedCost,
      },
    });
  }

  return grouped.size;
}
