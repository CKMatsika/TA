import prisma from "./database.js";

export async function createResource(params: {
  studentProfileId: string;
  notebookId: string;
  resourceType: string;
  title: string;
  contentJson?: string;
  sourceIds?: string[];
  isAiGenerated?: boolean;
}) {
  return prisma.studentGeneratedResource.create({
    data: {
      studentId: params.studentProfileId,
      notebookId: params.notebookId,
      resourceType: params.resourceType,
      title: params.title,
      contentJson: params.contentJson ?? "{}",
      sourceIds: params.sourceIds ?? [],
      isAiGenerated: params.isAiGenerated ?? true,
    },
  });
}

export async function listResources(studentProfileId: string, notebookId?: string) {
  const where: any = { studentId: studentProfileId };
  if (notebookId) where.notebookId = notebookId;
  return prisma.studentGeneratedResource.findMany({
    where,
    orderBy: { createdAt: "desc" },
  });
}

export async function getResource(resourceId: string) {
  const resource = await prisma.studentGeneratedResource.findUnique({ where: { id: resourceId } });
  if (!resource) throw new Error("Resource not found");
  return resource;
}

export async function deleteResource(resourceId: string) {
  await prisma.studentGeneratedResource.delete({ where: { id: resourceId } });
}
