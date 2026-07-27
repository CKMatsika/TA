import prisma from "./database.js";

export async function listProviders() {
  return prisma.aIProviderConfig.findMany({
    include: { models: true },
    orderBy: { priority: "asc" },
  });
}

export async function getProvider(providerId: string) {
  return prisma.aIProviderConfig.findUnique({
    where: { id: providerId },
    include: { models: { orderBy: { costPer1KInput: "asc" } } },
  });
}

export async function getProviderByName(name: string) {
  return prisma.aIProviderConfig.findUnique({
    where: { name },
    include: { models: true },
  });
}

export async function createProvider(params: {
  name: string;
  providerType: string;
  displayName: string;
  isActive?: boolean;
  priority?: number;
  capabilities?: string[];
}) {
  return prisma.aIProviderConfig.create({
    data: {
      name: params.name,
      providerType: params.providerType,
      displayName: params.displayName,
      isActive: params.isActive ?? true,
      priority: params.priority ?? 0,
      capabilities: params.capabilities ?? ["text", "chat"],
    },
  });
}

export async function updateProvider(providerId: string, params: Partial<{
  name: string;
  providerType: string;
  displayName: string;
  isActive: boolean;
  priority: number;
  capabilities: string[];
}>) {
  return prisma.aIProviderConfig.update({
    where: { id: providerId },
    data: params,
  });
}

export async function deleteProvider(providerId: string) {
  return prisma.aIProviderConfig.delete({ where: { id: providerId } });
}

export async function listModels(providerId?: string) {
  const where: Record<string, unknown> = {};
  if (providerId) where.providerId = providerId;
  return prisma.aIModelConfig.findMany({
    where,
    include: { provider: true },
    orderBy: { costPer1KInput: "asc" },
  });
}

export async function getModel(modelId: string) {
  return prisma.aIModelConfig.findUnique({
    where: { id: modelId },
    include: { provider: true },
  });
}

export async function createModel(params: {
  providerId: string;
  modelId: string;
  displayName: string;
  capabilities?: string[];
  maxTokens?: number;
  maxInputTokens?: number;
  costPer1KInput?: number;
  costPer1KOutput?: number;
  isActive?: boolean;
  isFallback?: boolean;
}) {
  return prisma.aIModelConfig.create({
    data: {
      providerId: params.providerId,
      modelId: params.modelId,
      displayName: params.displayName,
      capabilities: params.capabilities ?? [],
      maxTokens: params.maxTokens ?? 4096,
      maxInputTokens: params.maxInputTokens ?? 128000,
      costPer1KInput: params.costPer1KInput ?? 0,
      costPer1KOutput: params.costPer1KOutput ?? 0,
      isActive: params.isActive ?? true,
      isFallback: params.isFallback ?? false,
    },
  });
}

export async function updateModel(modelConfigId: string, params: Partial<{
  modelId: string;
  displayName: string;
  capabilities: string[];
  maxTokens: number;
  maxInputTokens: number;
  costPer1KInput: number;
  costPer1KOutput: number;
  isActive: boolean;
  isFallback: boolean;
}>) {
  return prisma.aIModelConfig.update({
    where: { id: modelConfigId },
    data: params,
  });
}

export async function deleteModel(modelConfigId: string) {
  return prisma.aIModelConfig.delete({ where: { id: modelConfigId } });
}

export async function findBestModel(capabilities: string[]) {
  const models = await prisma.aIModelConfig.findMany({
    where: { isActive: true },
    include: { provider: true },
    orderBy: { costPer1KInput: "asc" },
  });

  for (const model of models) {
    if (!model.provider.isActive) continue;
    const hasAllCaps = capabilities.every((c) => model.capabilities.includes(c));
    if (hasAllCaps) return model;
  }

  return models[0] ?? null;
}
