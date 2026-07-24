import prisma from "./database.js";
import type { $Enums } from "../generated/prisma/index.js";

export type NotebookStatus = $Enums.NotebookStatus;
export type ResourceKind = $Enums.ResourceKind;

export async function listNotebooks(filters?: {
  teacherId?: string;
  classId?: string;
  subject?: string;
  status?: NotebookStatus;
}) {
  const where: Record<string, unknown> = {};
  if (filters?.teacherId) where.teacherId = filters.teacherId;
  if (filters?.classId) where.classId = filters.classId;
  if (filters?.subject) where.subject = filters.subject;
  if (filters?.status) where.status = filters.status;
  return prisma.notebook.findMany({
    where,
    include: { sources: true, generatedResources: true, conversations: true },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getNotebook(id: string) {
  return prisma.notebook.findUnique({
    where: { id },
    include: {
      sources: true,
      generatedResources: { orderBy: { createdAt: "desc" } },
      conversations: { include: { messages: true }, orderBy: { updatedAt: "desc" } },
    },
  });
}

export async function createNotebook(data: {
  title: string;
  description?: string;
  subject: string;
  classId?: string;
  teacherId: string;
  topicId?: string;
  subTopicId?: string;
  lessonId?: string;
  curriculumId?: string;
}) {
  return prisma.notebook.create({ data });
}

export async function updateNotebook(id: string, data: {
  title?: string;
  description?: string;
  status?: NotebookStatus;
  sourceIds?: string[];
}) {
  return prisma.notebook.update({ where: { id }, data });
}

export async function deleteNotebook(id: string) {
  return prisma.notebook.delete({ where: { id } });
}

export async function addSourceToNotebook(notebookId: string, sourceId: string) {
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId } });
  if (!notebook) throw new Error("Notebook not found");
  const sourceIds = [...new Set([...notebook.sourceIds, sourceId])];
  return prisma.notebook.update({ where: { id: notebookId }, data: { sourceIds } });
}

export async function removeSourceFromNotebook(notebookId: string, sourceId: string) {
  const notebook = await prisma.notebook.findUnique({ where: { id: notebookId } });
  if (!notebook) throw new Error("Notebook not found");
  const sourceIds = notebook.sourceIds.filter((id) => id !== sourceId);
  return prisma.notebook.update({ where: { id: notebookId }, data: { sourceIds } });
}

// ── Notebook Chat ──────────────────────────────────────────────────────

export async function createChat(notebookId: string, title?: string) {
  return prisma.notebookChat.create({
    data: { notebookId, title: title ?? "New Chat" },
  });
}

export async function listChats(notebookId: string) {
  return prisma.notebookChat.findMany({
    where: { notebookId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getChat(id: string) {
  return prisma.notebookChat.findUnique({
    where: { id },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export async function addChatMessage(data: {
  chatId: string;
  role: "USER" | "ASSISTANT" | "SYSTEM";
  content: string;
  citations?: string;
}) {
  const msg = await prisma.notebookChatMessage.create({
    data: {
      chatId: data.chatId,
      role: data.role,
      content: data.content,
      citations: data.citations ?? "[]",
    },
  });
  await prisma.notebookChat.update({
    where: { id: data.chatId },
    data: { updatedAt: new Date() },
  });
  return msg;
}

// ── Generated Resources ────────────────────────────────────────────────

export async function listGeneratedResources(notebookId: string) {
  return prisma.generatedResource.findMany({
    where: { notebookId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createGeneratedResource(data: {
  notebookId: string;
  sourceId?: string;
  kind: ResourceKind;
  title: string;
  content: string;
  citations?: string;
}) {
  return prisma.generatedResource.create({ data });
}

// ── AI Queries ─────────────────────────────────────────────────────────

export async function listAiQueries(notebookId: string) {
  return prisma.aiQuery.findMany({
    where: { notebookId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createAiQuery(data: {
  notebookId: string;
  sourceId?: string;
  question: string;
  answer: string;
  citations?: string;
}) {
  return prisma.aiQuery.create({ data });
}