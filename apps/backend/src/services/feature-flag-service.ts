import prisma from "./database.js";

const DEFAULT_FEATURES = [
  "tutor", "homework_socratic", "practice_generation", "remediation",
  "revision_planner", "exam_readiness", "parent_guidance", "copilot",
  "quality_checker", "ocr", "audio",
];

export async function getAllFlags() {
  const flags = await prisma.aIFeatureFlag.findMany();
  const flagMap = new Map(flags.map((f) => [f.feature, f]));

  return DEFAULT_FEATURES.map((feature) => {
    const existing = flagMap.get(feature);
    return {
      feature,
      isEnabled: existing?.isEnabled ?? shouldFeatureBeEnabled(feature),
      limits: existing?.limits ? safeJsonParse(existing.limits) : {},
      config: existing?.config ? safeJsonParse(existing.config) : {},
      createdAt: existing?.createdAt ?? null,
      updatedAt: existing?.updatedAt ?? null,
    };
  });
}

export async function getFlag(feature: string) {
  let flag = await prisma.aIFeatureFlag.findUnique({ where: { feature } });
  if (!flag) {
    flag = await prisma.aIFeatureFlag.create({
      data: {
        feature,
        isEnabled: shouldFeatureBeEnabled(feature),
        limits: "{}",
        config: "{}",
      },
    });
  }
  return flag;
}

export async function setFlag(feature: string, data: {
  isEnabled?: boolean;
  limits?: Record<string, unknown>;
  config?: Record<string, unknown>;
}) {
  return prisma.aIFeatureFlag.upsert({
    where: { feature },
    create: {
      feature,
      isEnabled: data.isEnabled ?? true,
      limits: JSON.stringify(data.limits ?? {}),
      config: JSON.stringify(data.config ?? {}),
    },
    update: {
      ...(data.isEnabled !== undefined ? { isEnabled: data.isEnabled } : {}),
      ...(data.limits ? { limits: JSON.stringify(data.limits) } : {}),
      ...(data.config ? { config: JSON.stringify(data.config) } : {}),
    },
  });
}

export async function isFeatureEnabled(feature: string): Promise<boolean> {
  try {
    const flag = await prisma.aIFeatureFlag.findUnique({ where: { feature } });
    if (!flag) return shouldFeatureBeEnabled(feature);
    return flag.isEnabled;
  } catch {
    return true;
  }
}

function shouldFeatureBeEnabled(feature: string): boolean {
  const envKey = `AI_ENABLE_${feature.toUpperCase()}`;
  const envVal = process.env[envKey];
  if (envVal === undefined) return true;
  return envVal === "true" || envVal === "1";
}

function safeJsonParse(val: string | null): Record<string, unknown> {
  if (!val) return {};
  try { return JSON.parse(val); } catch { return {}; }
}
