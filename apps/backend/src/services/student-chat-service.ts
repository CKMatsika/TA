import prisma from "./database.js";

export async function createChat(studentProfileId: string, notebookId: string) {
  return prisma.studentChat.create({
    data: { studentId: studentProfileId, notebookId },
  });
}

export async function listChats(studentProfileId: string) {
  return prisma.studentChat.findMany({
    where: { studentId: studentProfileId },
    include: { messages: { orderBy: { createdAt: "asc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getChat(chatId: string) {
  const chat = await prisma.studentChat.findUnique({
    where: { id: chatId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
  if (!chat) throw new Error("Chat not found");
  return chat;
}

export async function addMessage(params: {
  chatId: string;
  role: string;
  content: string;
  citations?: string;
}) {
  await prisma.studentChat.update({ where: { id: params.chatId }, data: { updatedAt: new Date() } });
  return prisma.studentChatMessage.create({
    data: {
      chatId: params.chatId,
      role: params.role,
      content: params.content,
      citations: params.citations ?? "[]",
    },
  });
}

export async function deleteChat(chatId: string) {
  await prisma.studentChat.delete({ where: { id: chatId } });
}
