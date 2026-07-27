import prisma from "./database.js";
import { defaultRegistry } from "./ai/index.js";

export async function generateParentGuidance(params: {
  householdId: string;
  studentId: string;
  type: "weekly" | "daily" | "alert" | "positive";
  periodStart?: string;
  periodEnd?: string;
}) {
  const student = await prisma.studentProfile.findUnique({
    where: { id: params.studentId },
    include: {
      learnerProfile: true,
      subjectMastery: true,
      streaks: { orderBy: { lastDate: "desc" }, take: 1 },
    },
  });

  if (!student) throw new Error("Student not found");

  const masterySummary = student.subjectMastery.map((sm) => ({
    subjectId: sm.subjectId,
    completed: sm.lessonsCompleted,
    mastered: sm.lessonsMastered,
    score: sm.averageMasteryScore,
  }));

  const weakSubjects = masterySummary.filter((m) => (m.score ?? 0) < 60 && m.score !== null);
  const strongSubjects = masterySummary.filter((m) => (m.score ?? 0) >= 75);
  const strengthNames = strongSubjects.map((s) => s.subjectId);
  const weakNames = weakSubjects.map((s) => s.subjectId);

  const hasInactivity = student.learnerProfile
    ? !student.learnerProfile.lastActivityAt
    || (Date.now() - student.learnerProfile.lastActivityAt.getTime()) > 3 * 86400000
    : false;

  const streakCount = student.streaks?.[0]?.count ?? 0;
  const lessonsCompleted = student.learnerProfile?.lessonsCompleted ?? 0;
  const lessonsMastered = student.learnerProfile?.lessonsMastered ?? 0;

  const prompt = `Generate a parent guidance report for a Zimbabwean ${params.type} update.

Student: ${student.firstName} ${student.lastName}
Lessons completed: ${lessonsCompleted} | Mastered: ${lessonsMastered}
Streak: ${streakCount} days
${hasInactivity ? "⚠️ Student may be inactive (no activity in 3+ days)" : ""}

Subject performance:
${JSON.stringify(masterySummary, null, 2)}

Return valid JSON: {
  "title": string,
  "summary": string (2-3 sentences suitable for a parent),
  "subjectStrengths": string[],
  "topicsNeedingSupport": string[],
  "suggestedQuestions": string[] (questions parents can ask their child),
  "homeActivities": string[] (simple activities parents can do at home),
  "positiveMessages": string[] (encouraging messages about progress),
  "recommendedStudyMinutes": number (per day),
  "breakRecommended": boolean,
  "evidenceSummary": string (data-driven summary)
}`;

  const result = await defaultRegistry.chat(
    [
      { role: "system", content: "You are a parent guidance assistant for a Zimbabwean home-learning platform. Output ONLY valid JSON." },
      { role: "user", content: prompt },
    ],
    { jsonMode: true, temperature: 0.3, maxTokens: 2048, feature: "parent_guidance", studentId: params.studentId }
  );

  const parsed = JSON.parse(result.content);

  const report = await prisma.parentGuidanceReport.create({
    data: {
      householdId: params.householdId,
      studentId: params.studentId,
      type: params.type,
      title: parsed.title ?? `${params.type.charAt(0).toUpperCase() + params.type.slice(1)} Update`,
      summary: parsed.summary ?? "No summary available",
      subjectStrengths: JSON.stringify(parsed.subjectStrengths ?? strengthNames),
      topicsNeedingSupport: JSON.stringify(parsed.topicsNeedingSupport ?? weakNames),
      suggestedQuestions: JSON.stringify(parsed.suggestedQuestions ?? []),
      homeActivities: JSON.stringify(parsed.homeActivities ?? []),
      positiveMessages: JSON.stringify(parsed.positiveMessages ?? []),
      recommendedStudyMinutes: parsed.recommendedStudyMinutes ?? 30,
      breakRecommended: parsed.breakRecommended ?? hasInactivity,
      evidenceSummary: parsed.evidenceSummary ?? "",
      inactivityAlert: hasInactivity,
      revisionReminders: "[]",
    },
  });

  return report;
}

export async function getParentGuidanceReports(householdId: string, limit = 10) {
  return prisma.parentGuidanceReport.findMany({
    where: { householdId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getParentGuidanceReport(reportId: string) {
  return prisma.parentGuidanceReport.findUnique({
    where: { id: reportId },
  });
}

export async function markReportAsRead(reportId: string) {
  return prisma.parentGuidanceReport.update({
    where: { id: reportId },
    data: { parentRead: true },
  });
}

export async function recordParentFeedback(reportId: string, feedback: string) {
  return prisma.parentGuidanceReport.update({
    where: { id: reportId },
    data: { parentFeedback: feedback },
  });
}
