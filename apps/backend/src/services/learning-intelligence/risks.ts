import prisma from "../database.js";

export async function calculateRiskSignals(studentId: string) {
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86400000);
  const fourteenDaysAgo = new Date(now.getTime() - 14 * 86400000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 86400000);

  const [
    snapshots,
    learnerProfile,
    studySessions,
    learningEvents,
    recentEvents,
    olderEvents,
    goals,
    streaks,
  ] = await Promise.all([
    prisma.masterySnapshot.findMany({
      where: { studentId, currentState: "AT_RISK_OF_DECAY" },
    }),
    prisma.learnerProfile.findUnique({ where: { studentId } }),
    prisma.studySession.findMany({
      where: { studentId },
      orderBy: { startTime: "desc" },
    }),
    prisma.learningEvent.findMany({
      where: { studentId, timestamp: { gte: thirtyDaysAgo } },
      orderBy: { timestamp: "desc" },
    }),
    prisma.learningEvent.findMany({
      where: { studentId, timestamp: { gte: sevenDaysAgo } },
      orderBy: { timestamp: "desc" },
    }),
    prisma.learningEvent.findMany({
      where: {
        studentId,
        timestamp: { gte: fourteenDaysAgo, lt: sevenDaysAgo },
      },
    }),
    prisma.learningGoal.findMany({ where: { studentId } }),
    prisma.streak.findFirst({
      where: { studentId, isActive: true },
      orderBy: { updatedAt: "desc" },
    }),
  ]);

  const signals: Array<{
    type: string;
    level: string;
    evidence: any[];
    confidence: number;
    recommendedAction: string;
    generatedAt: Date;
    expiresAt: Date;
  }> = [];

  // 1. MASTERY_DECAY
  if (snapshots.length > 0) {
    signals.push({
      type: "MASTERY_DECAY",
      level: snapshots.length >= 3 ? "HIGH" : snapshots.length >= 2 ? "MODERATE" : "LOW",
      evidence: snapshots.map((s) => ({
        objectiveId: s.objectiveId,
        currentState: s.currentState,
        previousState: s.previousState,
        masteryScore: s.masteryScore,
        lastDemonstratedAt: s.lastDemonstratedAt,
        stateChangedAt: s.stateChangedAt,
        stateChangeReason: s.stateChangeReason,
      })),
      confidence: Math.min(1, snapshots.length * 0.25),
      recommendedAction: `Review ${snapshots.length} decaying objective(s) through spaced repetition and practice.`,
      generatedAt: now,
      expiresAt: new Date(now.getTime() + 14 * 86400000),
    });
  }

  // 2. FALLING_BEHIND_PLAN
  const activeGoals = goals.filter((g) => !g.achieved);
  for (const goal of activeGoals) {
    if (!goal.deadline) continue;
    const daysRemaining = Math.max(1, Math.ceil((goal.deadline.getTime() - now.getTime()) / 86400000));
    const totalDays = Math.max(1, Math.ceil((goal.deadline.getTime() - goal.createdAt.getTime()) / 86400000));
    const expectedProgress = Math.min(1, (totalDays - daysRemaining) / totalDays);
    const actualProgress = goal.target > 0 ? goal.current / goal.target : 0;

    if (actualProgress < expectedProgress * 0.7) {
      signals.push({
        type: "FALLING_BEHIND_PLAN",
        level: actualProgress < expectedProgress * 0.4 ? "HIGH" : "MODERATE",
        evidence: [
          { goalType: goal.goalType, target: goal.target, current: goal.current, deadline: goal.deadline, expectedProgress, actualProgress, gap: expectedProgress - actualProgress },
        ],
        confidence: 0.7,
        recommendedAction: `Adjust study schedule to spend more time on "${goal.goalType}" goal. Consider revising target or deadline.`,
        generatedAt: now,
        expiresAt: new Date(now.getTime() + 7 * 86400000),
      });
    }
  }

  // 3. LOW_STUDY_CONSISTENCY
  const streakCount = streaks?.count ?? 0;
  const sessionCount = studySessions.length;
  if (streakCount < 3 || sessionCount < 5) {
    signals.push({
      type: "LOW_STUDY_CONSISTENCY",
      level: streakCount === 0 ? "HIGH" : "MODERATE",
      evidence: [
        { currentStreak: streakCount, totalStudySessions: sessionCount, lastActivity: learnerProfile?.lastActivityAt },
      ],
      confidence: 0.8,
      recommendedAction: "Establish a consistent daily study routine. Start with 15-minute sessions to build habit.",
      generatedAt: now,
      expiresAt: new Date(now.getTime() + 7 * 86400000),
    });
  }

  // 4. ENGAGEMENT_DECLINE
  const recentCount = recentEvents.length;
  const olderCount = olderEvents.length;
  if (olderCount > 0 && recentCount < olderCount * 0.5) {
    signals.push({
      type: "ENGAGEMENT_DECLINE",
      level: recentCount === 0 ? "HIGH" : "MODERATE",
      evidence: [
        { recentEventCount: recentCount, previousEventCount: olderCount, declineRatio: olderCount > 0 ? recentCount / olderCount : 0 },
      ],
      confidence: 0.65,
      recommendedAction: "Investigate cause of reduced engagement. Consider shorter study sessions or different activity types.",
      generatedAt: now,
      expiresAt: new Date(now.getTime() + 7 * 86400000),
    });
  }

  // 5. PROLONGED_INACTIVITY
  const lastActivity = learnerProfile?.lastActivityAt;
  if (lastActivity) {
    const daysSinceActivity = Math.floor((now.getTime() - lastActivity.getTime()) / 86400000);
    if (daysSinceActivity >= 3) {
      signals.push({
        type: "PROLONGED_INACTIVITY",
        level: daysSinceActivity >= 7 ? "HIGH" : "MODERATE",
        evidence: [
          { lastActivityAt: lastActivity, daysSinceActivity },
        ],
        confidence: Math.min(1, daysSinceActivity / 14),
        recommendedAction: daysSinceActivity >= 7
          ? "Send re-engagement notification. Check for technical issues or external factors affecting study."
          : "Gentle reminder to resume study activities.",
        generatedAt: now,
        expiresAt: new Date(now.getTime() + 3 * 86400000),
      });
    }
  }

  // Expire old unresolved signals
  await prisma.educationalRiskSignal.updateMany({
    where: { studentId, isResolved: false, expiresAt: { lt: now } },
    data: { isResolved: true, resolvedAt: now, resolutionReason: "Expired" },
  });

  // Create or update signals (avoid duplicates)
  const created = [];
  for (const sig of signals) {
    const existing = await prisma.educationalRiskSignal.findFirst({
      where: {
        studentId,
        type: sig.type,
        isResolved: false,
        generatedAt: { gte: sevenDaysAgo },
      },
    });
    if (existing) {
      created.push(await prisma.educationalRiskSignal.update({
        where: { id: existing.id },
        data: {
          level: sig.level,
          evidence: sig.evidence as any,
          confidence: sig.confidence,
          recommendedAction: sig.recommendedAction,
          expiresAt: sig.expiresAt,
          updatedAt: now,
        },
      }));
    } else {
      created.push(await prisma.educationalRiskSignal.create({
        data: { studentId, ...sig, evidence: sig.evidence as any },
      }));
    }
  }

  return created;
}

export async function getRiskSignals(studentId: string, resolved?: boolean) {
  const where: any = { studentId };
  if (resolved !== undefined) where.isResolved = resolved;

  return prisma.educationalRiskSignal.findMany({
    where,
    orderBy: [
      { isResolved: "asc" },
      { level: "desc" },
      { generatedAt: "desc" },
    ],
  });
}

export async function resolveRiskSignal(id: string, reason: string) {
  return prisma.educationalRiskSignal.update({
    where: { id },
    data: {
      isResolved: true,
      resolvedAt: new Date(),
      resolutionReason: reason,
    },
  });
}

export async function expireStaleSignals() {
  const now = new Date();
  const result = await prisma.educationalRiskSignal.updateMany({
    where: { isResolved: false, expiresAt: { lt: now } },
    data: {
      isResolved: true,
      resolvedAt: now,
      resolutionReason: "Automatically expired",
    },
  });
  return { expiredCount: result.count };
}
