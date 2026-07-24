import { Router } from "express";
import { generateResource } from "../services/generation-service.js";
import * as audit from "../services/audit-service.js";

const router = Router();

const RESOURCE_TYPES = [
  "LESSON_SUMMARY", "STUDY_GUIDE", "FAQ", "BRIEFING_DOCUMENT",
  "REVISION_NOTES", "FLASHCARD_DECK", "QUIZ", "MIND_MAP",
  "AUDIO_OVERVIEW", "VIDEO_OVERVIEW", "EXAM_GUIDE", "KEY_TERMS", "MISCONCEPTIONS",
];

async function handleGenerate(req: any, res: any, resourceType: string) {
  try {
    const { notebookId, lessonId, title, sourceIds, creatorId, language, generationParams, organisationId, schoolId, useMock } = req.body;
    if (!notebookId) return res.status(400).json({ error: "notebookId required" });
    if (!title) return res.status(400).json({ error: "title required" });
    if (!sourceIds?.length) return res.status(400).json({ error: "sourceIds required" });
    if (!creatorId) return res.status(400).json({ error: "creatorId required" });

    const resource = await generateResource({
      resourceType,
      notebookId,
      lessonId,
      title,
      sourceIds,
      creatorId,
      language,
      generationParams,
      organisationId,
      schoolId,
      useMock,
    });

    await audit.logAudit({
      userId: creatorId,
      action: "GENERATE",
      entityType: "GeneratedResource",
      entityId: resource.id,
      details: { resourceType, title },
    });

    res.status(201).json(resource);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
}

router.post("/generate-summary", (req, res) => handleGenerate(req, res, "LESSON_SUMMARY"));
router.post("/generate-study-guide", (req, res) => handleGenerate(req, res, "STUDY_GUIDE"));
router.post("/generate-faq", (req, res) => handleGenerate(req, res, "FAQ"));
router.post("/generate-briefing", (req, res) => handleGenerate(req, res, "BRIEFING_DOCUMENT"));
router.post("/generate-revision-notes", (req, res) => handleGenerate(req, res, "REVISION_NOTES"));
router.post("/generate-flashcards", (req, res) => handleGenerate(req, res, "FLASHCARD_DECK"));
router.post("/generate-quiz", (req, res) => handleGenerate(req, res, "QUIZ"));
router.post("/generate-mind-map", (req, res) => handleGenerate(req, res, "MIND_MAP"));
router.post("/generate-audio", (req, res) => handleGenerate(req, res, "AUDIO_OVERVIEW"));
router.post("/generate-video", (req, res) => handleGenerate(req, res, "VIDEO_OVERVIEW"));
router.post("/generate-exam-guide", (req, res) => handleGenerate(req, res, "EXAM_GUIDE"));
router.post("/generate-key-terms", (req, res) => handleGenerate(req, res, "KEY_TERMS"));
router.post("/generate-misconceptions", (req, res) => handleGenerate(req, res, "MISCONCEPTIONS"));

export default router;
