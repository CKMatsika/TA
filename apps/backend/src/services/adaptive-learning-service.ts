import prisma from "./database.js";
import { logger } from "./observability.js";
import crypto from "crypto";
import QRCode from "qrcode";

// ── Types ──────────────────────────────────────────────────────────────

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface GoalInput {
  studentId: string;
  goalType: string;
  target: number;
  subjectId?: string;
  deadline?: string;
}

export interface ScheduleInput {
  studentId: string;
  dayOfWeek: number;
  startTime: string;
  durationMinutes: number;
  subjectId?: string;
}

export interface ChallengeInput {
  name: string;
  description?: string;
  challengeType: string;
  subjectId?: string;
  criteriaType: string;
  criteriaValue: number;
  xpReward?: number;
  badgeId?: string;
  startDate: string;
  endDate: string;
  createdBy?: string;
}

export interface QuestInput {
  title: string;
  description?: string;
  questType: string;
  subjectId?: string;
  topicId?: string;
  requirements?: string;
  xpReward?: number;
  badgeId?: string;
  certificateTemplate?: string;
}

export interface StudyGroupInput {
  name: string;
  description?: string;
  subjectId?: string;
  levelId?: string;
  schoolId?: string;
  isPublic?: boolean;
  createdById: string;
  maxMembers?: number;
}

export interface DiscussionInput {
  groupId: string;
  authorId: string;
  title: string;
  content: string;
  isAnnouncement?: boolean;
}

export interface PeerMentorInput {
  mentorId: string;
  menteeId: string;
  subjectId?: string;
  topicId?: string;
  scheduledAt?: string;
}

// ── 1. Learning Goals ──────────────────────────────────────────────────

export async function createGoal(data: GoalInput) {
  return prisma.learningGoal.create({ data });
}

export async function getGoal(id: string) {
  return prisma.learningGoal.findUnique({ where: { id } });
}

export async function getGoals(studentId: string): Promise<PaginatedResult<any>> {
  const items = await prisma.learningGoal.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
  });
  return { items, total: items.length, page: 1, pageSize: items.length || 1, totalPages: 1 };
}

export async function updateGoal(id: string, data: Partial<GoalInput>) {
  return prisma.learningGoal.update({ where: { id }, data });
}

export async function deleteGoal(id: string) {
  await prisma.learningGoal.delete({ where: { id } });
}

export async function trackGoalProgress(id: string, current: number) {
  const goal = await prisma.learningGoal.update({
    where: { id },
    data: { current },
  });
  if (goal.current >= goal.target && !goal.achieved) {
    const updated = await prisma.learningGoal.update({
      where: { id },
      data: { achieved: true, achievedAt: new Date() },
    });
    await notifyGoalAchieved(goal.studentId, id, goal.goalType).catch(() => {});
    return updated;
  }
  return goal;
}

// ── 2. Study Schedules ────────────────────────────────────────────────

export async function createSchedule(data: ScheduleInput) {
  return prisma.studySchedule.create({ data });
}

export async function getSchedules(studentId: string) {
  return prisma.studySchedule.findMany({
    where: { studentId, isActive: true },
    orderBy: [{ dayOfWeek: "asc" }, { startTime: "asc" }],
  });
}

export async function updateSchedule(id: string, data: Partial<ScheduleInput>) {
  return prisma.studySchedule.update({ where: { id }, data });
}

export async function deleteSchedule(id: string) {
  await prisma.studySchedule.delete({ where: { id } });
}

// ── 3. XP Level System ────────────────────────────────────────────────

export async function getXPLevels() {
  return prisma.xPLevel.findMany({ orderBy: { level: "asc" } });
}

export async function getLevelForXP(xp: number) {
  const level = await prisma.xPLevel.findFirst({
    where: { minXP: { lte: xp }, maxXP: { gte: xp } },
    orderBy: { level: "desc" },
  });
  return level ?? (await prisma.xPLevel.findFirst({ orderBy: { level: "asc" } }));
}

// ── 4. Challenges ─────────────────────────────────────────────────────

export async function createChallenge(data: ChallengeInput) {
  return prisma.challenge.create({
    data: { ...data, startDate: new Date(data.startDate), endDate: new Date(data.endDate) },
  });
}

export async function getChallenges(page = 1, pageSize = 20): Promise<PaginatedResult<any>> {
  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    prisma.challenge.findMany({
      skip,
      take: pageSize,
      where: { isActive: true },
      orderBy: { startDate: "desc" },
    }),
    prisma.challenge.count({ where: { isActive: true } }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function joinChallenge(challengeId: string, studentId: string) {
  return prisma.challengeParticipation.create({ data: { challengeId, studentId } });
}

export async function updateChallengeProgress(challengeId: string, studentId: string, progress: number) {
  const participation = await prisma.challengeParticipation.findUnique({
    where: { challengeId_studentId: { challengeId, studentId } },
  });
  if (!participation) throw new Error("Not participating in this challenge");
  const challenge = await prisma.challenge.findUnique({ where: { id: challengeId } });
  if (!challenge) throw new Error("Challenge not found");
  const completed = progress >= challenge.criteriaValue;
  const updated = await prisma.challengeParticipation.update({
    where: { challengeId_studentId: { challengeId, studentId } },
    data: { progress, completed, completedAt: completed ? new Date() : undefined },
  });
  if (completed) await notifyChallengeCompleted(studentId, challengeId, challenge.name).catch(() => {});
  return updated;
}

export async function getChallengeLeaderboard(challengeId: string) {
  return prisma.challengeParticipation.findMany({
    where: { challengeId },
    orderBy: { progress: "desc" },
    take: 50,
  });
}

// ── 5. Quests ─────────────────────────────────────────────────────────

export async function createQuest(data: QuestInput) {
  return prisma.quest.create({ data });
}

export async function getQuests(studentId?: string): Promise<PaginatedResult<any>> {
  const items = await prisma.quest.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });
  let progress: any[] = [];
  if (studentId) {
    progress = await prisma.questProgress.findMany({ where: { studentId } });
  }
  const enriched = items.map((q) => {
    const p = progress.find((p) => p.questId === q.id);
    return { ...q, progress: p?.progress ?? 0, completed: p?.completed ?? false, questProgressId: p?.id };
  });
  return { items: enriched, total: enriched.length, page: 1, pageSize: enriched.length || 1, totalPages: 1 };
}

export async function startQuest(questId: string, studentId: string) {
  return prisma.questProgress.create({ data: { questId, studentId } });
}

export async function updateQuestProgress(questId: string, studentId: string, progress: number) {
  const completed = progress >= 1.0;
  const qp = await prisma.questProgress.upsert({
    where: { questId_studentId: { questId, studentId } },
    update: { progress, completed, completedAt: completed ? new Date() : undefined },
    create: { questId, studentId, progress, completed, completedAt: completed ? new Date() : undefined },
  });
  return qp;
}

// ── 6. Certificates ───────────────────────────────────────────────────

export async function issueCertificate(data: {
  studentId: string;
  certificateType: string;
  title: string;
  description?: string;
  recipientName: string;
  achievementDetail?: string;
  templateUsed?: string;
}) {
  const uniqueHash = crypto.createHash("sha256").update(`${data.studentId}:${data.certificateType}:${Date.now()}`).digest("hex");
  return prisma.certificate.create({ data: { ...data, uniqueHash } });
}

export async function getCertificates(studentId: string) {
  return prisma.certificate.findMany({
    where: { studentId },
    orderBy: { issueDate: "desc" },
  });
}

export async function verifyCertificate(hash: string) {
  return prisma.certificate.findUnique({ where: { uniqueHash: hash } });
}

// ── 7. Study Groups ───────────────────────────────────────────────────

export async function createStudyGroup(data: StudyGroupInput) {
  const group = await prisma.studyGroup.create({ data });
  await prisma.groupMembership.create({
    data: { groupId: group.id, studentId: data.createdById, role: "moderator" },
  });
  return group;
}

export async function getStudyGroups(page = 1, pageSize = 20): Promise<PaginatedResult<any>> {
  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    prisma.studyGroup.findMany({
      skip,
      take: pageSize,
      where: { isPublic: true },
      orderBy: { createdAt: "desc" },
    }),
    prisma.studyGroup.count({ where: { isPublic: true } }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

export async function joinStudyGroup(groupId: string, studentId: string) {
  return prisma.groupMembership.create({ data: { groupId, studentId } });
}

export async function leaveStudyGroup(groupId: string, studentId: string) {
  await prisma.groupMembership.delete({
    where: { groupId_studentId: { groupId, studentId } },
  });
}

export async function getGroupMembers(groupId: string) {
  return prisma.groupMembership.findMany({ where: { groupId } });
}

// ── 8. Group Discussions ──────────────────────────────────────────────

export async function createDiscussion(data: DiscussionInput) {
  return prisma.groupDiscussion.create({ data });
}

export async function getDiscussions(groupId: string) {
  return prisma.groupDiscussion.findMany({
    where: { groupId },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
  });
}

export async function createDiscussionMessage(discussionId: string, authorId: string, content: string) {
  return prisma.discussionMessage.create({ data: { discussionId, authorId, content } });
}

export async function getDiscussionMessages(discussionId: string) {
  return prisma.discussionMessage.findMany({
    where: { discussionId },
    orderBy: { createdAt: "asc" },
  });
}

// ── 9. Peer Mentoring ─────────────────────────────────────────────────

export async function scheduleMentorSession(data: PeerMentorInput) {
  return prisma.peerMentorSession.create({
    data: { ...data, scheduledAt: data.scheduledAt ? new Date(data.scheduledAt) : undefined },
  });
}

export async function completeMentorSession(id: string, mentorNotes?: string) {
  return prisma.peerMentorSession.update({
    where: { id },
    data: { status: "completed", completedAt: new Date(), mentorNotes },
  });
}

export async function rateMentorSession(id: string, menteeRating: number) {
  return prisma.peerMentorSession.update({ where: { id }, data: { menteeRating } });
}

export async function getMentorSessions(studentId: string) {
  const [asMentor, asMentee] = await Promise.all([
    prisma.peerMentorSession.findMany({ where: { mentorId: studentId }, orderBy: { createdAt: "desc" } }),
    prisma.peerMentorSession.findMany({ where: { menteeId: studentId }, orderBy: { createdAt: "desc" } }),
  ]);
  return { asMentor, asMentee };
}

// ── 10. Engagement Score ──────────────────────────────────────────────

export async function calculateEngagementScore(studentId: string) {
  const [goals, scheduleCount, challenges, quests, groups, mentors] = await Promise.all([
    prisma.learningGoal.findMany({ where: { studentId } }),
    prisma.studySchedule.count({ where: { studentId, isActive: true } }),
    prisma.challengeParticipation.findMany({ where: { studentId } }),
    prisma.questProgress.findMany({ where: { studentId } }),
    prisma.groupMembership.count({ where: { studentId } }),
    prisma.peerMentorSession.findMany({
      where: { OR: [{ mentorId: studentId }, { menteeId: studentId }] },
    }),
  ]);

  const goalRatio = goals.length > 0 ? goals.filter((g) => g.achieved).length / goals.length : 0;
  const challengeRatio = challenges.length > 0 ? challenges.filter((c) => c.completed).length / challenges.length : 0;
  const questRatio = quests.length > 0 ? quests.filter((q) => q.completed).length / quests.length : 0;
  const socialScore = Math.min(1, (groups + mentors.length) / 10);

  const engagementScore = Math.round((goalRatio * 0.25 + challengeRatio * 0.2 + questRatio * 0.2 + Math.min(1, scheduleCount / 7) * 0.15 + socialScore * 0.2) * 100) / 100;
  const confidenceScore = Math.round((goalRatio * 0.3 + challengeRatio * 0.25 + questRatio * 0.25 + socialScore * 0.2) * 100) / 100;
  const readinessScore = Math.round((engagementScore * 0.5 + confidenceScore * 0.5) * 100) / 100;

  let motivationIndicator = "neutral";
  if (engagementScore >= 0.7) motivationIndicator = "highly_motivated";
  else if (engagementScore >= 0.5) motivationIndicator = "motivated";
  else if (engagementScore < 0.3) motivationIndicator = "low";

  return prisma.engagementScore.upsert({
    where: { studentId },
    update: { engagementScore, confidenceScore, readinessScore, motivationIndicator, lastCalculatedAt: new Date() },
    create: { studentId, engagementScore, confidenceScore, readinessScore, motivationIndicator, lastCalculatedAt: new Date() },
  });
}

export async function getEngagementScore(studentId: string) {
  return prisma.engagementScore.findUnique({ where: { studentId } });
}

// ── 11. Adaptive Recommendations ───────────────────────────────────────

export async function getAdaptiveRecommendations(studentId: string) {
  const [profile, engagement] = await Promise.all([
    prisma.learnerProfile.findUnique({ where: { studentId } }),
    prisma.engagementScore.findUnique({ where: { studentId } }),
  ]);

  const style = profile?.explanationStyle ?? "simple";
  const pace = profile?.learningPace ?? "adaptive";
  const engagementScore = engagement?.engagementScore ?? 0.5;

  let recommendedDifficulty = "moderate";
  if (engagementScore < 0.3) recommendedDifficulty = "easy";
  else if (engagementScore > 0.7) recommendedDifficulty = "hard";

  return {
    recommendedExplanationStyle: style,
    recommendedPace: pace === "adaptive" ? (engagementScore > 0.6 ? "fast" : "moderate") : pace,
    recommendedDifficulty,
    engagementScore,
    confidenceScore: engagement?.confidenceScore ?? 0.5,
    readinessScore: engagement?.readinessScore ?? 0.5,
    weakTopics: engagement?.weakTopics ? JSON.parse(engagement.weakTopics) : [],
    strongTopics: engagement?.strongTopics ? JSON.parse(engagement.strongTopics) : [],
  };
}

// ── 12. Dashboard ─────────────────────────────────────────────────────

export async function getStudentDashboard(studentId: string) {
  const [goals, schedules, challenges, quests, engagement, groups, certificates] = await Promise.all([
    prisma.learningGoal.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.studySchedule.findMany({ where: { studentId, isActive: true }, orderBy: { dayOfWeek: "asc" } }),
    prisma.challengeParticipation.findMany({
      where: { studentId, completed: false },
      take: 5,
    }),
    prisma.questProgress.findMany({ where: { studentId }, take: 5 }),
    prisma.engagementScore.findUnique({ where: { studentId } }),
    prisma.groupMembership.count({ where: { studentId } }),
    prisma.certificate.count({ where: { studentId } }),
  ]);

  return {
    goals: { items: goals, achieved: goals.filter((g) => g.achieved).length, total: goals.length },
    schedules,
    activeChallenges: challenges,
    activeQuests: quests,
    engagement,
    groupCount: groups,
    certificateCount: certificates,
  };
}

// ── 13. QR Code for Certificates ──────────────────────────────────────

export async function generateCertificateQR(id: string) {
  const cert = await prisma.certificate.findUnique({ where: { id } });
  if (!cert) throw new Error("Certificate not found");
  const qrPayload = JSON.stringify({
    hash: cert.uniqueHash,
    student: cert.recipientName,
    title: cert.title,
    issued: cert.issueDate.toISOString(),
  });
  const qrDataURL = await QRCode.toDataURL(qrPayload, { width: 300, margin: 2 });
  await prisma.certificate.update({ where: { id }, data: { qrData: qrPayload } });
  return { qrDataURL, qrPayload, uniqueHash: cert.uniqueHash };
}

// ── 14. Spaced Repetition (SM-2) ──────────────────────────────────────

export async function createSpacedRepetitionItem(data: {
  studentId: string;
  subjectId?: string;
  topicId?: string;
  cardType: string;
  frontText: string;
  backText: string;
}) {
  return prisma.spacedRepetitionItem.create({
    data: { ...data, nextReviewAt: new Date() },
  });
}

export async function getDueItems(studentId: string, limit = 20) {
  return prisma.spacedRepetitionItem.findMany({
    where: { studentId, isActive: true, nextReviewAt: { lte: new Date() } },
    orderBy: { nextReviewAt: "asc" },
    take: limit,
  });
}

export async function reviewSpacedRepetitionItem(id: string, quality: number) {
  // SM-2 algorithm
  const item = await prisma.spacedRepetitionItem.findUnique({ where: { id } });
  if (!item) throw new Error("Item not found");

  let ef = item.easinessFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (ef < 1.3) ef = 1.3;

  let interval: number;
  if (quality < 3) {
    interval = 1;
  } else if (item.repetitions === 0) {
    interval = 1;
  } else if (item.repetitions === 1) {
    interval = 6;
  } else {
    interval = Math.round(item.interval * ef);
  }

  const nextReview = new Date();
  nextReview.setDate(nextReview.getDate() + interval);

  return prisma.spacedRepetitionItem.update({
    where: { id },
    data: {
      easinessFactor: ef,
      interval,
      repetitions: quality >= 3 ? item.repetitions + 1 : 0,
      nextReviewAt: nextReview,
      lastReviewAt: new Date(),
      lastQuality: quality,
    },
  });
}

export async function getSpacedRepetitionStats(studentId: string) {
  const [total, due, reviewed] = await Promise.all([
    prisma.spacedRepetitionItem.count({ where: { studentId, isActive: true } }),
    prisma.spacedRepetitionItem.count({
      where: { studentId, isActive: true, nextReviewAt: { lte: new Date() } },
    }),
    prisma.spacedRepetitionItem.count({
      where: { studentId, isActive: true, lastReviewAt: { not: null } },
    }),
  ]);
  return { total, due, reviewed, retention: total > 0 ? Math.round((reviewed / total) * 100) : 0 };
}

// ── 15. Mock Examinations ─────────────────────────────────────────────

export async function createMockExam(data: {
  studentId: string;
  title: string;
  subjectId?: string;
  levelId?: string;
  durationMinutes?: number;
  totalMarks?: number;
  questionCount?: number;
}) {
  return prisma.mockExam.create({
    data: {
      ...data,
      durationMinutes: data.durationMinutes ?? 120,
      totalMarks: data.totalMarks ?? 100,
      questionCount: data.questionCount ?? 10,
    },
  });
}

export async function startMockExam(id: string) {
  const exam = await prisma.mockExam.findUnique({ where: { id } });
  if (!exam) throw new Error("Mock exam not found");
  if (exam.status !== "pending") throw new Error("Exam already started or completed");
  return prisma.mockExam.update({
    where: { id },
    data: { status: "in_progress", startTime: new Date(), startedAt: new Date() },
  });
}

export async function submitMockExam(id: string, answers: Record<string, string>, score: number, totalMarks: number) {
  const percentage = totalMarks > 0 ? Math.round((score / totalMarks) * 100) : 0;
  return prisma.mockExam.update({
    where: { id },
    data: {
      status: "completed",
      endTime: new Date(),
      completedAt: new Date(),
      answers: JSON.stringify(answers),
      score,
      percentage,
      passed: percentage >= 50,
    },
  });
}

export async function getMockExams(studentId: string, status?: string) {
  const where: any = { studentId };
  if (status) where.status = status;
  return prisma.mockExam.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function getExamCountdown(studentId: string) {
  const upcoming = await prisma.mockExam.findMany({
    where: { studentId, status: "pending" },
    orderBy: { createdAt: "asc" },
    take: 1,
  });
  if (upcoming.length === 0) return null;
  const exam = upcoming[0];
  return {
    examId: exam.id,
    title: exam.title,
    durationMinutes: exam.durationMinutes,
    createdAt: exam.createdAt,
    ready: true,
  };
}

// ── 16. Knowledge Map ─────────────────────────────────────────────────

export async function getKnowledgeMap(studentId: string) {
  const engagement = await prisma.engagementScore.findUnique({ where: { studentId } });
  const kg = engagement?.knowledgeGraph ? JSON.parse(engagement.knowledgeGraph) : {};
  const weak: string[] = engagement?.weakTopics ? JSON.parse(engagement.weakTopics) : [];
  const strong: string[] = engagement?.strongTopics ? JSON.parse(engagement.strongTopics) : [];

  const nodes = [
    ...weak.map((t: string) => ({ id: t, label: t, status: "weak" as const })),
    ...strong.map((t: string) => ({ id: t, label: t, status: "strong" as const })),
  ];

  const edges: Array<{ source: string; target: string; type: string }> = [];
  if (kg.dependencies) {
    for (const [topic, deps] of Object.entries(kg.dependencies)) {
      for (const dep of deps as string[]) {
        edges.push({ source: dep, target: topic, type: "prerequisite" });
      }
    }
  }

  return { nodes, edges, weakTopics: weak, strongTopics: strong };
}

export async function updateKnowledgeMap(studentId: string, data: { nodes: any[]; edges: any[] }) {
  const engagement = await prisma.engagementScore.findUnique({ where: { studentId } });
  const existing = engagement?.knowledgeGraph ? JSON.parse(engagement.knowledgeGraph) : {};
  const updated = { ...existing, dependencies: {}, topics: data.nodes };

  for (const edge of data.edges) {
    if (!updated.dependencies[edge.target]) updated.dependencies[edge.target] = [];
    if (!updated.dependencies[edge.target].includes(edge.source)) {
      updated.dependencies[edge.target].push(edge.source);
    }
  }

  const weak = data.nodes.filter((n: any) => n.status === "weak").map((n: any) => n.label ?? n.id);
  const strong = data.nodes.filter((n: any) => n.status === "strong").map((n: any) => n.label ?? n.id);

  return prisma.engagementScore.update({
    where: { studentId },
    data: {
      knowledgeGraph: JSON.stringify(updated),
      weakTopics: JSON.stringify(weak),
      strongTopics: JSON.stringify(strong),
      lastCalculatedAt: new Date(),
    },
  });
}

// ── 17. Notifications ─────────────────────────────────────────────────

async function createNotification(data: {
  userId: string;
  userType: string;
  studentId?: string;
  type: string;
  title: string;
  body: string;
  data?: any;
}) {
  return prisma.notification.create({
    data: {
      userId: data.userId,
      userType: data.userType,
      studentId: data.studentId,
      type: data.type,
      title: data.title,
      body: data.body,
      data: data.data ? JSON.stringify(data.data) : "{}",
      sentAt: new Date(),
    },
  });
}

export async function notifyGoalAchieved(studentId: string, goalId: string, goalType: string) {
  return createNotification({
    userId: studentId,
    userType: "STUDENT",
    type: "goal_achieved",
    title: "Goal Achieved!",
    body: `You completed your ${goalType.replace("_", " ")} goal!`,
    data: { goalId, goalType },
  });
}

export async function notifyChallengeCompleted(studentId: string, challengeId: string, name: string) {
  return createNotification({
    userId: studentId,
    userType: "STUDENT",
    type: "challenge_completed",
    title: "Challenge Complete!",
    body: `You finished the "${name}" challenge!`,
    data: { challengeId },
  });
}

export async function notifyQuestCompleted(studentId: string, questId: string, title: string) {
  return createNotification({
    userId: studentId,
    userType: "STUDENT",
    type: "quest_completed",
    title: "Quest Complete!",
    body: `You completed the "${title}" quest!`,
    data: { questId },
  });
}

export async function notifyCertificateIssued(studentId: string, certificateId: string, title: string) {
  return createNotification({
    userId: studentId,
    userType: "STUDENT",
    type: "certificate_issued",
    title: "New Certificate!",
    body: `You earned a certificate: "${title}"`,
    data: { certificateId },
  });
}

export async function notifyMentorSessionScheduled(studentId: string, sessionId: string, mentorId: string) {
  return createNotification({
    userId: studentId,
    userType: "STUDENT",
    type: "mentor_scheduled",
    title: "Mentor Session Scheduled",
    body: "A peer mentoring session has been scheduled.",
    data: { sessionId, mentorId },
  });
}

export async function getNotifications(studentId: string, unreadOnly = false) {
  const where: any = { studentId };
  if (unreadOnly) where.read = false;
  return prisma.notification.findMany({ where, orderBy: { createdAt: "desc" } });
}

export async function markNotificationRead(id: string) {
  return prisma.notification.update({ where: { id }, data: { read: true } });
}

export async function getUnreadNotificationCount(studentId: string) {
  return prisma.notification.count({ where: { studentId, read: false } });
}

// ── 18. AI Learning Coach ─────────────────────────────────────────────

export async function createCoachSession(studentId: string, sessionType: string) {
  const session = await prisma.coachSession.create({
    data: { studentId, sessionType },
  });
  // Auto-generate coach greeting based on session type
  let greeting = "";
  const profile = await prisma.learnerProfile.findUnique({ where: { studentId } });
  const engagement = await prisma.engagementScore.findUnique({ where: { studentId } });

  switch (sessionType) {
    case "check_in":
      greeting = `Hi there! Let's see how your learning is going. You've completed ${profile?.lessonsCompleted ?? 0} lessons so far.`;
      break;
    case "goal_review":
      greeting = "Let's review your learning goals. What would you like to focus on?";
      break;
    case "struggle_help":
      greeting = "I see you might be struggling. Tell me what's challenging you.";
      break;
    case "motivation":
      if (engagement && engagement.engagementScore > 0.6) {
        greeting = "You're doing great! Your engagement score is strong. Keep it up!";
      } else {
        greeting = "Every expert was once a beginner. Let's find ways to make learning fun again!";
      }
      break;
    default:
      greeting = "How can I help you with your learning today?";
  }

  await prisma.coachMessage.create({
    data: { sessionId: session.id, role: "coach", content: greeting },
  });

  return session;
}

export async function sendCoachMessage(sessionId: string, content: string) {
  const msg = await prisma.coachMessage.create({
    data: { sessionId, role: "student", content },
  });
  // Auto-reply based on content analysis (simplified)
  const lower = content.toLowerCase();
  let reply = "";
  if (lower.includes("struggl") || lower.includes("difficult") || lower.includes("hard") || lower.includes("help")) {
    reply = "I understand this is challenging. Break it down into smaller steps. Would you like me to suggest some resources?";
  } else if (lower.includes("goal") || lower.includes("plan") || lower.includes("schedule")) {
    reply = "Setting goals is smart! Make sure they are specific and time-bound. Want to create a new study goal?";
  } else if (lower.includes("motivat") || lower.includes("tired") || lower.includes("bored")) {
    reply = "It's normal to feel this way. Try changing your study environment or taking a short break. You've got this!";
  } else if (lower.includes("exam") || lower.includes("test") || lower.includes("quiz")) {
    reply = "Exam preparation works best with consistent review. Try spaced repetition and mock tests to build confidence!";
  } else {
    reply = "Thank you for sharing. Keep up the great work! Is there anything specific you'd like help with?";
  }

  await prisma.coachMessage.create({
    data: { sessionId, role: "coach", content: reply },
  });

  return { student: msg, coach: { role: "coach", content: reply } };
}

export async function getCoachSession(sessionId: string) {
  return prisma.coachSession.findUnique({
    where: { id: sessionId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export async function getCoachSessions(studentId: string) {
  return prisma.coachSession.findMany({
    where: { studentId },
    orderBy: { createdAt: "desc" },
    include: { messages: { orderBy: { createdAt: "asc" } } },
    take: 10,
  });
}

// ── 19. Enhanced Adaptive Recommendations ─────────────────────────────

export async function getEnhancedRecommendations(studentId: string) {
  const [profile, engagement, streak, recentGoals, recentSessions, dueItems, mockExams] = await Promise.all([
    prisma.learnerProfile.findUnique({ where: { studentId } }),
    prisma.engagementScore.findUnique({ where: { studentId } }),
    prisma.streak.findFirst({ where: { studentId }, orderBy: { updatedAt: "desc" } }),
    prisma.learningGoal.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, take: 10 }),
    prisma.coachSession.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, take: 5 }),
    prisma.spacedRepetitionItem.count({ where: { studentId, isActive: true, nextReviewAt: { lte: new Date() } } }),
    prisma.mockExam.findMany({ where: { studentId }, orderBy: { createdAt: "desc" }, take: 3 }),
  ]);

  // Difficulty based on actual performance history
  const recentCompletedExams = mockExams.filter((e) => e.status === "completed");
  const avgScore = recentCompletedExams.length > 0
    ? recentCompletedExams.reduce((sum, e) => sum + (e.percentage ?? 0), 0) / recentCompletedExams.length
    : 50;

  let recommendedDifficulty = "moderate";
  if (avgScore < 40) recommendedDifficulty = "easy";
  else if (avgScore < 60) recommendedDifficulty = "moderate";
  else if (avgScore < 80) recommendedDifficulty = "hard";
  else recommendedDifficulty = "challenge";

  // Pace based on streak consistency + goal completion rate
  const streakDays = streak?.count ?? 0;
  const completedGoals = recentGoals.filter((g) => g.achieved).length;
  const goalRate = recentGoals.length > 0 ? completedGoals / recentGoals.length : 0.5;

  let recommendedPace = "moderate";
  if (streakDays >= 14 && goalRate >= 0.7) recommendedPace = "fast";
  else if (streakDays >= 7 && goalRate >= 0.5) recommendedPace = "moderate";
  else recommendedPace = "slow";

  // Style based on past coach interactions + profile
  const style = profile?.explanationStyle ?? "simple";
  const engagementScore = engagement?.engagementScore ?? 0.5;

  // Topic focus from weak topics
  const weakTopics = engagement?.weakTopics ? JSON.parse(engagement.weakTopics) : [];
  const strongTopics = engagement?.strongTopics ? JSON.parse(engagement.strongTopics) : [];

  return {
    recommendedDifficulty,
    recommendedPace,
    recommendedExplanationStyle: style,
    engagementScore,
    confidenceScore: engagement?.confidenceScore ?? 0.5,
    readinessScore: engagement?.readinessScore ?? 0.5,
    weakTopics,
    strongTopics,
    streakDays,
    goalCompletionRate: Math.round(goalRate * 100),
    averageExamScore: Math.round(avgScore),
    spacedRepetitionDue: dueItems,
    recommendationReasoning: {
      difficulty: avgScore < 40 ? "Your recent exam average is below 40%, suggesting easier material" :
                   avgScore < 80 ? `Your exam average of ${Math.round(avgScore)}% is in the moderate range` :
                   "You're scoring above 80% on exams, ready for challenge material",
      pace: streakDays >= 14 ? `You have a ${streakDays}-day streak with high goal achievement — fast pace recommended` :
            streakDays >= 7 ? "Consistent weekly activity supports moderate pace" :
            "Building consistency first — slow and steady pace recommended",
    },
  };
}

// ── 20. Challenge Scopes ──────────────────────────────────────────────

export async function getChallengesByScope(scope: string, page = 1, pageSize = 20): Promise<PaginatedResult<any>> {
  const skip = (page - 1) * pageSize;
  const [items, total] = await Promise.all([
    prisma.challenge.findMany({
      skip,
      take: pageSize,
      where: { isActive: true, scope },
      orderBy: { startDate: "desc" },
    }),
    prisma.challenge.count({ where: { isActive: true, scope } }),
  ]);
  return { items, total, page, pageSize, totalPages: Math.ceil(total / pageSize) };
}

// ── 21. Exam Countdown ────────────────────────────────────────────────

export async function getExamCountdowns(studentId: string) {
  const exams = await prisma.mockExam.findMany({
    where: { studentId, status: { in: ["pending", "in_progress"] } },
    orderBy: { createdAt: "asc" },
  });
  return exams.map((e) => {
    const elapsed = e.startedAt ? Math.floor((Date.now() - e.startedAt.getTime()) / 60000) : 0;
    const remaining = Math.max(0, e.durationMinutes - elapsed);
    return {
      id: e.id,
      title: e.title,
      status: e.status,
      durationMinutes: e.durationMinutes,
      remainingMinutes: remaining,
      elapsedMinutes: elapsed,
      isExpired: remaining <= 0 && e.status === "in_progress",
    };
  });
}
