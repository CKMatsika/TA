import prisma from "./database.js";

export async function awardPoints(params: {
  studentProfileId: string;
  source: string;
  points: number;
  description?: string;
  sourceId?: string;
}) {
  return prisma.pointTransaction.create({
    data: {
      studentId: params.studentProfileId,
      source: params.source as any,
      points: params.points,
      description: params.description ?? null,
      sourceId: params.sourceId ?? null,
    },
  });
}

export async function updateStreak(studentProfileId: string, streakType = "DAILY_STUDY") {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let streak = await prisma.streak.findUnique({
    where: { studentId_streakType: { studentId: studentProfileId, streakType } },
  });

  if (!streak) {
    return prisma.streak.create({
      data: {
        studentId: studentProfileId,
        streakType,
        count: 1,
        startDate: today,
        lastDate: today,
      },
    });
  }

  const lastDate = new Date(streak.lastDate);
  lastDate.setHours(0, 0, 0, 0);
  const diffDays = Math.floor((today.getTime() - lastDate.getTime()) / 86400000);

  if (diffDays === 0) return streak;

  const newCount = diffDays === 1 ? streak.count + 1 : 1;
  const newStart = diffDays === 1 ? streak.startDate : today;

  return prisma.streak.update({
    where: { studentId_streakType: { studentId: studentProfileId, streakType } },
    data: { count: newCount, startDate: newStart, lastDate: today },
  });
}

export async function getLeaderboard(params: {
  scope?: string;
  curriculumId?: string;
  levelId?: string;
  subjectId?: string;
  period?: string;
  limit?: number;
}) {
  const where: any = {
    scope: (params.scope as any) ?? "NATIONAL",
    period: (params.period as any) ?? "WEEKLY",
  };
  if (params.curriculumId) where.curriculumId = params.curriculumId;
  if (params.levelId) where.levelId = params.levelId;
  if (params.subjectId) where.subjectId = params.subjectId;

  const leaderboards = await prisma.leaderboard.findMany({
    where,
    include: {
      entries: {
        orderBy: { score: "desc" },
        take: params.limit ?? 20,
        include: { student: { select: { id: true, firstName: true, lastName: true, username: true } } },
      },
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  });

  return leaderboards[0] ?? null;
}

export async function getAchievements(studentProfileId: string) {
  return prisma.studentAchievement.findMany({
    where: { studentId: studentProfileId },
    include: { achievement: true, badge: true },
    orderBy: { earnedAt: "desc" },
  });
}

export async function getPointHistory(studentProfileId: string, limit = 50) {
  return prisma.pointTransaction.findMany({
    where: { studentId: studentProfileId },
    orderBy: { createdAt: "desc" },
    take: limit,
  });
}

export async function getTotalPoints(studentProfileId: string) {
  const result = await prisma.pointTransaction.aggregate({
    where: { studentId: studentProfileId },
    _sum: { points: true },
  });
  return result._sum.points ?? 0;
}
