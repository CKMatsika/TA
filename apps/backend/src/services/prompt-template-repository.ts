import prisma from "./database.js";
import type { ResourceType } from "../generated/prisma/index.js";

export type { ResourceType };

export type PromptTemplateCreateInput = {
  name: string;
  resourceType: ResourceType;
  educationLevel?: string;
  gradeOrForm?: string;
  subject?: string;
  language?: string;
  ageGroup?: string;
  difficulty?: string;
  tone?: string;
  systemInstructions: string;
  userPromptTemplate: string;
  outputSchema?: string;
  version?: number;
  isActive?: boolean;
  isPlatformDefault?: boolean;
  organisationId?: string;
  createdById: string;
  approvedById?: string;
};

export type PromptTemplateUpdateInput = {
  name?: string;
  educationLevel?: string;
  gradeOrForm?: string;
  subject?: string;
  language?: string;
  ageGroup?: string;
  difficulty?: string;
  tone?: string;
  systemInstructions?: string;
  userPromptTemplate?: string;
  outputSchema?: string;
  isActive?: boolean;
  isPlatformDefault?: boolean;
  approvedById?: string;
};

export type TemplateListFilters = {
  resourceType?: ResourceType;
  isActive?: boolean;
  organisationId?: string;
  isPlatformDefault?: boolean;
};

export type ActiveTemplateOptions = {
  organisationId?: string;
  gradeOrForm?: string;
  subject?: string;
  language?: string;
};

export async function createTemplate(data: PromptTemplateCreateInput) {
  return prisma.promptTemplate.create({ data });
}

export async function getTemplate(id: string) {
  return prisma.promptTemplate.findUnique({
    where: { id },
    include: { createdBy: true },
  });
}

export async function listTemplates(filters?: TemplateListFilters) {
  const where: Record<string, unknown> = {};
  if (filters?.resourceType) where.resourceType = filters.resourceType;
  if (filters?.isActive !== undefined) where.isActive = filters.isActive;
  if (filters?.organisationId) where.organisationId = filters.organisationId;
  if (filters?.isPlatformDefault !== undefined) where.isPlatformDefault = filters.isPlatformDefault;

  return prisma.promptTemplate.findMany({
    where,
    orderBy: [{ resourceType: "asc" }, { version: "desc" }],
  });
}

export async function getActiveTemplate(resourceType: ResourceType, opts?: ActiveTemplateOptions) {
  // Priority: org-specific active template > platform default active template
  if (opts?.organisationId) {
    const orgTemplate = await prisma.promptTemplate.findFirst({
      where: {
        resourceType,
        organisationId: opts.organisationId,
        isActive: true,
        ...(opts.gradeOrForm && { gradeOrForm: opts.gradeOrForm }),
        ...(opts.subject && { subject: opts.subject }),
        ...(opts.language && { language: opts.language }),
      },
      orderBy: { version: "desc" },
    });
    if (orgTemplate) return orgTemplate;
  }

  return prisma.promptTemplate.findFirst({
    where: {
      resourceType,
      isPlatformDefault: true,
      isActive: true,
      organisationId: null,
      ...(opts?.gradeOrForm && { gradeOrForm: opts.gradeOrForm }),
      ...(opts?.subject && { subject: opts.subject }),
      ...(opts?.language && { language: opts.language }),
    },
    orderBy: { version: "desc" },
  });
}

export async function updateTemplate(id: string, data: PromptTemplateUpdateInput) {
  return prisma.promptTemplate.update({ where: { id }, data });
}

export async function deactivateTemplate(id: string) {
  return prisma.promptTemplate.update({
    where: { id },
    data: { isActive: false },
  });
}

export async function cloneTemplate(id: string, newVersion: number) {
  const original = await prisma.promptTemplate.findUniqueOrThrow({ where: { id } });

  const { id: _id, createdAt: _created, updatedAt: _updated, ...rest } = original;

  return prisma.promptTemplate.create({
    data: {
      ...rest,
      version: newVersion,
      isActive: true,
    },
  });
}
