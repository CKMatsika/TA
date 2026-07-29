import { Router } from "express";
import * as chatService from "../services/student-chat-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import { assertCanAccessStudent, AuthorizationError } from "../services/authorization.js";
import prisma from "../services/database.js";

const router = Router();

async function assertChatAccess(user: NonNullable<AuthenticatedRequest["user"]>, chatId: string) {
  const chat = await prisma.studentChat.findUnique({
    where: { id: chatId },
    select: { studentId: true },
  });
  if (!chat) throw new AuthorizationError("Chat not found");
  await assertCanAccessStudent(user, chat.studentId);
}

router.post("/chats", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, notebookId } = req.body;
    if (!studentProfileId || !notebookId) return res.status(400).json({ error: "studentProfileId and notebookId required" });
    if (req.user) await assertCanAccessStudent(req.user, studentProfileId);
    const chat = await chatService.createChat(studentProfileId, notebookId);
    res.status(201).json(chat);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/chats", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.query;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId query param required" });
    if (req.user) await assertCanAccessStudent(req.user, studentProfileId as string);
    const chats = await chatService.listChats(studentProfileId as string);
    res.json(chats);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/chats/:chatId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertChatAccess(req.user, req.params.chatId);
    const chat = await chatService.getChat(req.params.chatId);
    res.json(chat);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 404;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/chats/:chatId/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertChatAccess(req.user, req.params.chatId);
    const { role, content, citations } = req.body;
    if (!role || !content) return res.status(400).json({ error: "role and content required" });
    const msg = await chatService.addMessage({ chatId: req.params.chatId, role, content, citations });
    res.status(201).json(msg);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.delete("/chats/:chatId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertChatAccess(req.user, req.params.chatId);
    await chatService.deleteChat(req.params.chatId);
    res.json({ ok: true });
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 500;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
