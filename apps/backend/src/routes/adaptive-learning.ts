import { Router, Response } from "express";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";
import * as adaptive from "../services/adaptive-learning-service.js";

const router = Router();
router.use(requireAuth);

function uid(req: AuthenticatedRequest): string { return req.user!.sub; }

// ── Learning Goals ────────────────────────────────────────────────────

router.get("/goals", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getGoals(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/goals", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createGoal({ ...req.body, studentId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/goals/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const goal = await adaptive.getGoal(req.params.id);
    if (!goal) return res.status(404).json({ error: "Goal not found" });
    res.json(goal);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/goals/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.updateGoal(req.params.id, req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.delete("/goals/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { await adaptive.deleteGoal(req.params.id); res.json({ success: true }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/goals/:id/progress", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.trackGoalProgress(req.params.id, req.body.current)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Study Schedules ───────────────────────────────────────────────────

router.get("/schedules", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getSchedules(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/schedules", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createSchedule({ ...req.body, studentId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.put("/schedules/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.updateSchedule(req.params.id, req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.delete("/schedules/:id", async (req: AuthenticatedRequest, res: Response) => {
  try { await adaptive.deleteSchedule(req.params.id); res.json({ success: true }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── XP Levels ─────────────────────────────────────────────────────────

router.get("/xp-levels", async (_req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getXPLevels()); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/xp-levels/for-xp", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getLevelForXP(Number(req.query.xp) || 0)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Challenges ────────────────────────────────────────────────────────

router.get("/challenges", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    res.json(await adaptive.getChallenges(page, pageSize));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/challenges", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createChallenge(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/challenges/:id/join", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.joinChallenge(req.params.id, uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/challenges/:id/progress", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.updateChallengeProgress(req.params.id, uid(req), req.body.progress)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/challenges/:id/leaderboard", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getChallengeLeaderboard(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Quests ────────────────────────────────────────────────────────────

router.get("/quests", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getQuests(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/quests", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createQuest(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/quests/:id/start", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.startQuest(req.params.id, uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/quests/:id/progress", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.updateQuestProgress(req.params.id, uid(req), req.body.progress)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Certificates ──────────────────────────────────────────────────────

router.get("/certificates", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getCertificates(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/certificates", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.issueCertificate(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/certificates/verify/:hash", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const cert = await adaptive.verifyCertificate(req.params.hash);
    if (!cert) return res.status(404).json({ error: "Certificate not found" });
    res.json(cert);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Study Groups ──────────────────────────────────────────────────────

router.get("/groups", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    res.json(await adaptive.getStudyGroups(page, pageSize));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/groups", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createStudyGroup({ ...req.body, createdById: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/groups/:id/join", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.joinStudyGroup(req.params.id, uid(req))); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/groups/:id/leave", async (req: AuthenticatedRequest, res: Response) => {
  try { await adaptive.leaveStudyGroup(req.params.id, uid(req)); res.json({ success: true }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/groups/:id/members", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getGroupMembers(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Group Discussions ─────────────────────────────────────────────────

router.get("/groups/:groupId/discussions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getDiscussions(req.params.groupId)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/groups/:groupId/discussions", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.status(201).json(await adaptive.createDiscussion({ ...req.body, groupId: req.params.groupId, authorId: uid(req) }));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/discussions/:discussionId/messages", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getDiscussionMessages(req.params.discussionId)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/discussions/:discussionId/messages", async (req: AuthenticatedRequest, res: Response) => {
  try {
    res.status(201).json(await adaptive.createDiscussionMessage(req.params.discussionId, uid(req), req.body.content));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Peer Mentoring ────────────────────────────────────────────────────

router.get("/mentor-sessions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getMentorSessions(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/mentor-sessions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.scheduleMentorSession(req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/mentor-sessions/:id/complete", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.completeMentorSession(req.params.id, req.body.mentorNotes)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/mentor-sessions/:id/rate", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.rateMentorSession(req.params.id, req.body.rating)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Engagement ────────────────────────────────────────────────────────

router.get("/engagement", async (req: AuthenticatedRequest, res: Response) => {
  try {
    let score = await adaptive.getEngagementScore(uid(req));
    if (!score) score = await adaptive.calculateEngagementScore(uid(req));
    res.json(score);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/engagement/calculate", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.calculateEngagementScore(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Adaptive Recommendations ──────────────────────────────────────────

router.get("/recommendations", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getAdaptiveRecommendations(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Dashboard ─────────────────────────────────────────────────────────

router.get("/dashboard", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getStudentDashboard(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── QR Code ───────────────────────────────────────────────────────────

router.get("/certificates/:id/qr", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.generateCertificateQR(req.params.id)); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Spaced Repetition ─────────────────────────────────────────────────

router.get("/spaced-repetition/due", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getDueItems(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/spaced-repetition/items", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createSpacedRepetitionItem({ ...req.body, studentId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/spaced-repetition/items/:id/review", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.reviewSpacedRepetitionItem(req.params.id, req.body.quality)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/spaced-repetition/stats", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getSpacedRepetitionStats(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Mock Examinations ───────────────────────────────────────────────────

router.get("/mock-exams", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const status = req.query.status as string | undefined;
    res.json(await adaptive.getMockExams(uid(req), status));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/mock-exams", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createMockExam({ ...req.body, studentId: uid(req) })); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/mock-exams/:id/start", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.startMockExam(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.post("/mock-exams/:id/submit", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { answers, score, totalMarks } = req.body;
    res.json(await adaptive.submitMockExam(req.params.id, answers, score, totalMarks));
  } catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/mock-exams/countdown", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getExamCountdowns(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Knowledge Map ─────────────────────────────────────────────────────

router.get("/knowledge-map", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getKnowledgeMap(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.put("/knowledge-map", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.updateKnowledgeMap(uid(req), req.body)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Notifications ─────────────────────────────────────────────────────

router.get("/notifications", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const unreadOnly = req.query.unread === "true";
    res.json(await adaptive.getNotifications(uid(req), unreadOnly));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/notifications/unread-count", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json({ count: await adaptive.getUnreadNotificationCount(uid(req)) }); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/notifications/:id/read", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.markNotificationRead(req.params.id)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── AI Learning Coach ─────────────────────────────────────────────────

router.post("/coach/sessions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.status(201).json(await adaptive.createCoachSession(uid(req), req.body.sessionType)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

router.get("/coach/sessions", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getCoachSessions(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.get("/coach/sessions/:id", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const session = await adaptive.getCoachSession(req.params.id);
    if (!session) return res.status(404).json({ error: "Session not found" });
    res.json(session);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post("/coach/sessions/:id/messages", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.sendCoachMessage(req.params.id, req.body.content)); }
  catch (e: any) { res.status(400).json({ error: e.message }); }
});

// ── Enhanced Recommendations ──────────────────────────────────────────

router.get("/recommendations/enhanced", async (req: AuthenticatedRequest, res: Response) => {
  try { res.json(await adaptive.getEnhancedRecommendations(uid(req))); }
  catch (e: any) { res.status(500).json({ error: e.message }); }
});

// ── Challenge Scopes ──────────────────────────────────────────────────

router.get("/challenges/scope/:scope", async (req: AuthenticatedRequest, res: Response) => {
  try {
    const page = Number(req.query.page) || 1;
    const pageSize = Number(req.query.pageSize) || 20;
    res.json(await adaptive.getChallengesByScope(req.params.scope, page, pageSize));
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;
