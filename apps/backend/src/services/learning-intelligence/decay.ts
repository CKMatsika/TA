import prisma from "../database.js";
import { MasteryState } from "@teacher-assistant/shared";

interface DecayResult {
  isAtRisk: boolean;
  nextReviewAt: Date | null;
  reviewPriority: "HIGH" | "MEDIUM" | "LOW";
  reason?: string;
}

function calcNextReview(masteryScore: number, daysOverdue: number): Date {
  const baseDays = Math.max(1, Math.round(14 * (1 - masteryScore)));
  const interval = Math.max(1, baseDays - daysOverdue);
  const d = new Date();
  d.setDate(d.getDate() + interval);
  return d;
}

function calcPriority(masteryScore: number, daysSinceLast: number): "HIGH" | "MEDIUM" | "LOW" {
  if (masteryScore < 0.6 || daysSinceLast > 21) return "HIGH";
  if (masteryScore < 0.8 || daysSinceLast > 14) return "MEDIUM";
  return "LOW";
}

export function checkDecay(snapshot: {
  id: string;
  currentState: string;
  masteryScore: number | null;
  confidenceScore: number | null;
  lastDemonstratedAt: Date | null;
  nextReviewAt: Date | null;
  studentId: string;
  objectiveId: string;
}): DecayResult {
  const now = new Date();
  const last = snapshot.lastDemonstratedAt ?? snapshot.nextReviewAt ?? now;
  const daysSince = Math.floor((now.getTime() - last.getTime()) / 86400000);

  let isAtRisk = false;
  let reason: string | undefined;

  if (snapshot.currentState === MasteryState.MASTERED && daysSince > 14) {
    isAtRisk = true;
    reason = `Last demonstrated ${daysSince} days ago (>14 day threshold for mastered state)`;
  } else if (snapshot.currentState === MasteryState.APPROACHING_MASTERY && daysSince > 7) {
    isAtRisk = true;
    reason = `Last demonstrated ${daysSince} days ago (>7 day threshold for approaching mastery state)`;
  }

  const masteryScore = snapshot.masteryScore ?? 0;
  const reviewPriority = calcPriority(masteryScore, daysSince);
  const nextReviewAt = calcNextReview(masteryScore, Math.max(0, daysSince - 14));

  return { isAtRisk, nextReviewAt, reviewPriority, reason };
}

export async function checkAllDecay() {
  const now = new Date();
  const snapshots = await prisma.masterySnapshot.findMany({
    where: { nextReviewAt: { lte: now } },
  });

  const results: Array<{ snapshotId: string; decay: DecayResult }> = [];

  for (const snap of snapshots) {
    const decay = checkDecay(snap);

    const updates: any = {
      nextReviewAt: decay.nextReviewAt,
    };

    if (decay.isAtRisk) {
      updates.currentState = MasteryState.AT_RISK_OF_DECAY;
      updates.previousState = snap.currentState;
      updates.stateChangeReason = decay.reason;
      updates.stateChangedAt = new Date();
    }

    await prisma.masterySnapshot.update({
      where: { id: snap.id },
      data: updates,
    });

    results.push({ snapshotId: snap.id, decay });
  }

  return results;
}

export async function getDecayDue(studentId: string) {
  const now = new Date();
  return prisma.masterySnapshot.findMany({
    where: {
      studentId,
      nextReviewAt: { lte: now },
    },
    orderBy: { nextReviewAt: "asc" },
  });
}
