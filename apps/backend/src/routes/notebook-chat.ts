import { Router } from "express";
import * as repo from "../services/notebook-repository.js";
import * as sourceRepo from "../services/source-repository.js";
import { getDefaultAiProvider } from "../services/ai-provider.js";

const router = Router({ mergeParams: true });

router.get("/", async (req, res) => {
  try {
    const { notebookId } = req.params as { notebookId: string };
    const chats = await repo.listChats(notebookId);
    res.json(chats);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/", async (req, res) => {
  try {
    const { notebookId } = req.params as { notebookId: string };
    const { title } = req.body;
    const chat = await repo.createChat(notebookId, title);
    res.status(201).json(chat);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/:chatId", async (req, res) => {
  try {
    const chat = await repo.getChat(req.params.chatId);
    if (!chat) return res.status(404).json({ error: "Chat not found" });
    res.json(chat);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/:chatId/messages", async (req, res) => {
  try {
    const { chatId } = req.params as { chatId: string };
    const { content } = req.body;
    if (!content) return res.status(400).json({ error: "content required" });

    await repo.addChatMessage({
      chatId,
      role: "USER",
      content,
    });

    const chat = await repo.getChat(chatId);
    const notebookId = chat?.notebookId;
    let answer = "";
    const citations: Array<{ sourceId: string; sourceTitle: string; excerpt: string }> = [];

    if (notebookId) {
      const sources = await sourceRepo.listSources({});
      const context = sources.slice(0, 5).map((s) => s.extractedText ?? s.title).join("\n\n");

      const provider = getDefaultAiProvider();
      answer = await provider.chat([
        {
          role: "system",
          content:
            "You are a teaching assistant. Answer ONLY from the provided sources. " +
            "If you cannot find the answer in the sources, say: 'I could not find this information in the selected sources.' " +
            "NEVER hallucinate or make up information.",
        },
        {
          role: "user",
          content: `Question: ${content}\n\nSources:\n${context}`,
        },
      ]);
    } else {
      answer = "No notebook context available. Please select a notebook first.";
    }

    const assistantMsg = await repo.addChatMessage({
      chatId,
      role: "ASSISTANT",
      content: answer,
      citations: JSON.stringify(citations),
    });

    res.status(201).json({ assistantMessage: assistantMsg });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;