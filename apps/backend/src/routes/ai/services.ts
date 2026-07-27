import { Router } from "express";
import prisma from "../../services/database.js";
import { createAudioJob, getAudioJob, listAudioJobs, updateAudioJobStatus, } from "../../services/audio-service.js";
import { createOcrJob, getOcrJob, listOcrJobs, processOcr, confirmOcrText, updateOcrSubject, } from "../../services/ocr-service.js";
import { generateSummary, getSummary, listStudentSummaries, } from "../../services/summary-service.js";
import { analyseKnowledgeGaps, createRemediationPlan, getRemediationPlan, listRemediationPlans, updateRemediationPlanStatus, generatePracticeForGaps, } from "../../services/remediation-service.js";

const router = Router();

router.post("/audio", async (req, res) => {
  try {
    const job = await createAudioJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/audio/:jobId", async (req, res) => {
  try {
    const job = await getAudioJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "Audio job not found" });
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/audio", async (req, res) => {
  try {
    const jobs = await listAudioJobs(req.query.studentId as string, Number(req.query.limit) || 20);
    res.json(jobs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/audio/:jobId/status", async (req, res) => {
  try {
    const job = await updateAudioJobStatus(req.params.jobId, req.body.status, req.body);
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr", async (req, res) => {
  try {
    const job = await createOcrJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/ocr/:jobId", async (req, res) => {
  try {
    const job = await getOcrJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "OCR job not found" });
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/ocr", async (req, res) => {
  try {
    const jobs = await listOcrJobs(req.query.studentId as string, Number(req.query.limit) || 20);
    res.json(jobs);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/process", async (req, res) => {
  try {
    const result = await processOcr(req.params.jobId);
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/confirm", async (req, res) => {
  try {
    const job = await confirmOcrText(req.params.jobId, req.body.correctedText);
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/ocr/:jobId/subject", async (req, res) => {
  try {
    const job = await updateOcrSubject(req.params.jobId, req.body.subjectId, req.body.topicId);
    res.json(job);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/summaries/generate/:sessionId", async (req, res) => {
  try {
    const summary = await generateSummary(req.params.sessionId, req.body.studentId);
    res.status(201).json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/summaries/session/:sessionId", async (req, res) => {
  try {
    const summary = await getSummary(req.params.sessionId);
    if (!summary) return res.status(404).json({ error: "Summary not found" });
    res.json(summary);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/summaries", async (req, res) => {
  try {
    const summaries = await listStudentSummaries(req.query.studentId as string, Number(req.query.limit) || 20);
    res.json(summaries);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/analyse", async (req, res) => {
  try {
    const analysis = await analyseKnowledgeGaps(req.body.studentId, req.body.lessonId || req.body.subjectId);
    res.json(analysis);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/plan", async (req, res) => {
  try {
    const plan = await createRemediationPlan(req.body);
    res.status(201).json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/remediation/plan/:planId", async (req, res) => {
  try {
    const plan = await getRemediationPlan(req.params.planId);
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.get("/remediation", async (req, res) => {
  try {
    const plans = await listRemediationPlans(req.query.studentId as string);
    res.json(plans);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.patch("/remediation/:planId/status", async (req, res) => {
  try {
    const plan = await updateRemediationPlanStatus(req.params.planId, req.body.status);
    res.json(plan);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

router.post("/remediation/practice", async (req, res) => {
  try {
    const questions = await generatePracticeForGaps(req.body.studentId, req.body.gaps, req.body.count);
    res.json(questions);
  } catch (err) {
    res.status(400).json({ error: (err as Error).message });
  }
});

export default router;
