import prisma from "./database.js";

export async function createMindMap(data: {
  title: string;
  description?: string;
  notebookId?: string;
  lessonId?: string;
  creatorId: string;
  contentJson?: string;
}) {
  return prisma.mindMap.create({
    data: {
      title: data.title,
      description: data.description,
      notebookId: data.notebookId,
      lessonId: data.lessonId,
      creatorId: data.creatorId,
      contentJson: data.contentJson ?? "{}",
    },
  });
}

export async function getMindMap(id: string) {
  return prisma.mindMap.findUnique({ where: { id } });
}

export async function listMindMaps(filters?: {
  notebookId?: string;
  lessonId?: string;
  creatorId?: string;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.notebookId) where.notebookId = filters.notebookId;
  if (filters?.lessonId) where.lessonId = filters.lessonId;
  if (filters?.creatorId) where.creatorId = filters.creatorId;
  return prisma.mindMap.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function updateMindMap(id: string, data: {
  title?: string;
  description?: string;
  contentJson?: string;
}) {
  return prisma.mindMap.update({ where: { id }, data });
}

export async function validateMindMap(contentJson: string): Promise<{ valid: boolean; errors: string[] }> {
  const errors: string[] = [];
  try {
    const data = JSON.parse(contentJson);
    if (!data.nodes || !Array.isArray(data.nodes)) {
      errors.push("Missing or invalid 'nodes' array");
    }
    if (!data.edges || !Array.isArray(data.edges)) {
      errors.push("Missing or invalid 'edges' array");
    }
    if (data.nodes && data.edges) {
      const nodeIds = new Set(data.nodes.map((n: any) => n.id));
      for (const edge of data.edges) {
        if (!nodeIds.has(edge.source)) {
          errors.push(`Edge references missing source node: ${edge.source}`);
        }
        if (!nodeIds.has(edge.target)) {
          errors.push(`Edge references missing target node: ${edge.target}`);
        }
      }
      if (data.nodes.length > 100) {
        errors.push("Too many nodes (maximum 100)");
      }
      const ids = data.nodes.map((n: any) => n.id);
      const uniqueIds = new Set(ids);
      if (uniqueIds.size !== ids.length) {
        errors.push("Duplicate node IDs found");
      }
    }
  } catch {
    errors.push("Invalid JSON content");
  }
  return { valid: errors.length === 0, errors };
}

export async function deleteMindMap(id: string) {
  return prisma.mindMap.delete({ where: { id } });
}
