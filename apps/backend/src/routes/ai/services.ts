import { Router } from "express";
import prisma from "../../services/database.js";
import type { AuthenticatedRequest } from "../../middleware/auth-middleware.js";
import { requireAuth } from "../../middleware/auth-middleware.js";
import { assertCanAccessStudent, assertCanAccessOcrJob, assertCanAccessAudioJob, assertCanAccessRemediationPlan, assertCanAccessConversation, AuthorizationError, } from "../../services/authorization.js";
import { createAudioJob, getAudioJob, listAudioJobs, updateAudioJobStatus, } from "../../services/audio-service.js";
import { createOcrJob, getOcrJob, listOcrJobs, processOcr, confirmOcrText, updateOcrSubject, } from "../../services/ocr-service.js";
import { generateSummary, getSummary, listStudentSummaries, } from "../../services/summary-service.js";
import { analyseKnowledgeGaps, createRemediationPlan, getRemediationPlan, listRemediationPlans, updateRemediationPlanStatus, generatePracticeForGaps, } from "../../services/remediation-service.js";

const router = Router();

router.post("/audio", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const job = await createAudioJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/audio/:jobId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessAudioJob(req.user, req.params.jobId);
    const job = await getAudioJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "Audio job not found" });
    res.json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/audio", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const studentId = req.query.studentId as string | undefined;
    if (studentId && req.user) {
      await assertCanAccessStudent(req.user, studentId);
    }
    const jobs = await listAudioJobs(studentId, Number(req.query.limit) || 20);
    res.json(jobs);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/audio/:jobId/status", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessAudioJob(req.user, req.params.jobId);
    const job = await updateAudioJobStatus(req.params.jobId, req.body.status, req.body);
    res.json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/ocr", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const job = await createOcrJob(req.body);
    res.status(201).json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/ocr/:jobId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessOcrJob(req.user, req.params.jobId);
    const job = await getOcrJob(req.params.jobId);
    if (!job) return res.status(404).json({ error: "OCR job not found" });
    res.json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/ocr", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const studentId = req.query.studentId as string | undefined;
    if (studentId && req.user) {
      await assertCanAccessStudent(req.user, studentId);
    }
    const jobs = await listOcrJobs(studentId as string, Number(req.query.limit) || 20);
    res.json(jobs);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/process", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessOcrJob(req.user, req.params.jobId);
    const result = await processOcr(req.params.jobId);
    res.json(result);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/ocr/:jobId/confirm", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessOcrJob(req.user, req.params.jobId);
    const job = await confirmOcrText(req.params.jobId, req.body.correctedText);
    res.json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/ocr/:jobId/subject", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessOcrJob(req.user, req.params.jobId);
    const job = await updateOcrSubject(req.params.jobId, req.body.subjectId, req.body.topicId);
    res.json(job);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/summaries/generate/:sessionId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessConversation(req.user, req.params.sessionId);
    const summary = await generateSummary(req.params.sessionId, req.body.studentId);
    res.status(201).json(summary);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/summaries/session/:sessionId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const conversation = await prisma.tutorConversation.findUnique({
      where: { id: req.params.sessionId },
      select: { studentId: true },
    });
    if (conversation && req.user) {
      await assertCanAccessStudent(req.user, conversation.studentId);
    }
    const summary = await getSummary(req.params.sessionId);
    if (!summary) return res.status(404).json({ error: "Summary not found" });
    res.json(summary);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/summaries", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const studentId = req.query.studentId as string | undefined;
    if (studentId && req.user) {
      await assertCanAccessStudent(req.user, studentId);
    }
    const summaries = await listStudentSummaries(studentId as string, Number(req.query.limit) || 20);
    res.json(summaries);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/remediation/analyse", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const analysis = await analyseKnowledgeGaps(req.body.studentId, req.body.lessonId || req.body.subjectId);
    res.json(analysis);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/remediation/plan", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const plan = await createRemediationPlan(req.body);
    res.status(201).json(plan);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/remediation/plan/:planId", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessRemediationPlan(req.user, req.params.planId);
    const plan = await getRemediationPlan(req.params.planId);
    if (!plan) return res.status(404).json({ error: "Plan not found" });
    res.json(plan);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.get("/remediation", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const studentId = req.query.studentId as string | undefined;
    if (studentId && req.user) {
      await assertCanAccessStudent(req.user, studentId);
    }
    const plans = await listRemediationPlans(studentId as string);
    res.json(plans);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.patch("/remediation/:planId/status", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.user) await assertCanAccessRemediationPlan(req.user, req.params.planId);
    const plan = await updateRemediationPlanStatus(req.params.planId, req.body.status);
    res.json(plan);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

router.post("/remediation/practice", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    if (req.body.studentId && req.user) {
      await assertCanAccessStudent(req.user, req.body.studentId);
    }
    const questions = await generatePracticeForGaps(req.body.studentId, req.body.gaps, req.body.count);
    res.json(questions);
  } catch (err) {
    const status = err instanceof AuthorizationError ? (err as AuthorizationError).statusCode : 400;
    res.status(status).json({ error: (err as Error).message });
  }
});

export default router;
