import { Router } from "express";
import * as chatService from "../services/student-chat-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.post("/chats", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId, notebookId } = req.body;
    if (!studentProfileId || !notebookId) return res.status(400).json({ error: "studentProfileId and notebookId required" });
    const chat = await chatService.createChat(studentProfileId, notebookId);
    res.status(201).json(chat);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/chats", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { studentProfileId } = req.query;
    if (!studentProfileId) return res.status(400).json({ error: "studentProfileId query param required" });
    const chats = await chatService.listChats(studentProfileId as string);
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/chats/:chatId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const chat = await chatService.getChat(req.params.chatId);
    res.json(chat);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

router.post("/chats/:chatId/messages", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { role, content, citations } = req.body;
    if (!role || !content) return res.status(400).json({ error: "role and content required" });
    const msg = await chatService.addMessage({ chatId: req.params.chatId, role, content, citations });
    res.status(201).json(msg);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/chats/:chatId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await chatService.deleteChat(req.params.chatId);
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
