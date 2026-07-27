import { Router } from "express";
import { runCopilotAction, draftLessonPlan, } from "../../services/copilot-service.js";
import { generateSocraticResponse, checkAttempt, getSessionSummary, } from "../../services/socratic-service.js";

const router = Router();

router.post("/copilot/run", async (req, res) => {
  try {
    const result = await runCopilotAction(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/copilot/draft-lesson", async (req, res) => {
  try {
    const lesson = await draftLessonPlan(req.body);
    res.json(lesson);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/homework/socratic-response", async (req, res) => {
  try {
    const result = await generateSocraticResponse(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/homework/check-attempt", async (req, res) => {
  try {
    const result = await checkAttempt(req.body);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/homework/sessions/:id/summary", async (req, res) => {
  try {
    const summary = await getSessionSummary(req.params.id);
    res.json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
