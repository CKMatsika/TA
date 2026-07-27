import prisma from "./database.js";

export async function createTemplate(params: {
  key: string;
  name: string;
  description?: string;
  category: string;
  systemInstructions: string;
  userPromptTemplate: string;
  outputSchema?: string;
  createdBy?: string;
}) {
  const template = await prisma.promptTemplateBase.create({
    data: {
      key: params.key,
      name: params.name,
      description: params.description,
      category: params.category,
    },
  });

  await prisma.promptVersion.create({
    data: {
      templateId: template.id,
      version: 1,
      systemInstructions: params.systemInstructions,
      userPromptTemplate: params.userPromptTemplate,
      outputSchema: params.outputSchema,
      createdBy: params.createdBy,
      isActive: true,
      activatedAt: new Date(),
    },
  });

  return prisma.promptTemplateBase.findUnique({
    where: { id: template.id },
    include: { versions: { orderBy: { version: "desc" } } },
  });
}

export async function createTemplateVersion(params: {
  templateId: string;
  systemInstructions: string;
  userPromptTemplate: string;
  outputSchema?: string;
  changeNotes?: string;
  createdBy?: string;
  activate?: boolean;
}) {
  const currentVersion = await prisma.promptVersion.findFirst({
    where: { templateId: params.templateId },
    orderBy: { version: "desc" },
  });

  const version = (currentVersion?.version ?? 0) + 1;

  const promptVersion = await prisma.promptVersion.create({
    data: {
      templateId: params.templateId,
      version,
      systemInstructions: params.systemInstructions,
      userPromptTemplate: params.userPromptTemplate,
      outputSchema: params.outputSchema,
      changeNotes: params.changeNotes,
      createdBy: params.createdBy,
      isActive: params.activate ?? false,
      activatedAt: params.activate ? new Date() : undefined,
    },
  });

  if (params.activate) {
    await prisma.promptVersion.updateMany({
      where: { templateId: params.templateId, isActive: true, id: { not: promptVersion.id } },
      data: { isActive: false, activatedAt: null },
    });
  }

  return promptVersion;
}

export async function activateVersion(templateId: string, versionId: string) {
  await prisma.promptVersion.updateMany({
    where: { templateId, isActive: true },
    data: { isActive: false },
  });

  return prisma.promptVersion.update({
    where: { id: versionId },
    data: { isActive: true, activatedAt: new Date() },
  });
}

export async function getActiveVersion(templateKey: string) {
  const template = await prisma.promptTemplateBase.findUnique({
    where: { key: templateKey },
    include: { versions: { where: { isActive: true } } },
  });
  return template?.versions?.[0] ?? null;
}

export async function getTemplateWithVersions(templateId: string) {
  return prisma.promptTemplateBase.findUnique({
    where: { id: templateId },
    include: { versions: { orderBy: { version: "desc" } } },
  });
}

export async function listTemplates(category?: string) {
  const where: Record<string, unknown> = {};
  if (category) where.category = category;

  return prisma.promptTemplateBase.findMany({
    where,
    include: {
      versions: {
        where: { isActive: true },
        take: 1,
      },
    },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getTemplateByKey(key: string) {
  return prisma.promptTemplateBase.findUnique({
    where: { key },
    include: { versions: { orderBy: { version: "desc" } } },
  });
}
