import { Router } from "express";
import * as flashcards from "../services/flashcard-repository.js";

const router = Router();

router.get("/decks", async (req, res) => {
  try {
    const { notebookId, lessonId, creatorId, subjectId, page, pageSize } = req.query;
    const result = await flashcards.listDecks({
      notebookId: notebookId as string,
      lessonId: lessonId as string,
      creatorId: creatorId as string,
      subjectId: subjectId as string,
      page: page ? parseInt(page as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 20,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/decks", async (req, res) => {
  try {
    const deck = await flashcards.createDeck(req.body);
    res.status(201).json(deck);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/decks/:id", async (req, res) => {
  try {
    const deck = await flashcards.getDeck(req.params.id);
    if (!deck) return res.status(404).json({ error: "Deck not found" });
    res.json(deck);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/decks/:deckId/cards", async (req, res) => {
  try {
    const card = await flashcards.addCard({ deckId: req.params.deckId, ...req.body });
    res.status(201).json(card);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/decks/:deckId/cards/bulk", async (req, res) => {
  try {
    const cards = await flashcards.bulkAddCards(req.params.deckId, req.body.cards);
    res.status(201).json(cards);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.delete("/cards/:id", async (req, res) => {
  try {
    await flashcards.deleteCard(req.params.id);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.post("/reviews", async (req, res) => {
  try {
    const { studentId, cardId, rating } = req.body;
    if (!studentId || !cardId || rating === undefined) {
      return res.status(400).json({ error: "studentId, cardId, and rating required" });
    }
    const review = await flashcards.recordReview({ studentId, cardId, rating });
    res.json(review);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/reviews/due/:studentId", async (req, res) => {
  try {
    const { deckId } = req.query;
    const due = await flashcards.getDueCards(req.params.studentId, deckId as string);
    res.json(due);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/reviews/progress/:studentId/:deckId", async (req, res) => {
  try {
    const progress = await flashcards.getStudentDeckProgress(req.params.studentId, req.params.deckId);
    res.json(progress);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
