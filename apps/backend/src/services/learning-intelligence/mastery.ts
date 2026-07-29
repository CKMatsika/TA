import prisma from "../database.js";
import { MasteryState, MasteryEvidenceType } from "@teacher-assistant/shared";

const EVIDENCE_WEIGHTS: Record<string, number> = {
  [MasteryEvidenceType.OFFICIAL_ASSESSMENT]: 1.0,
  [MasteryEvidenceType.PRACTICE]: 0.7,
  [MasteryEvidenceType.QUIZ]: 0.7,
  [MasteryEvidenceType.REVISION]: 0.5,
  [MasteryEvidenceType.AI_ASSISTED]: 0.3,
  [MasteryEvidenceType.SELF_REPORTED]: 0.2,
};

function sigmoidConfidence(count: number): number {
  return 1 / (1 + Math.exp(-0.5 * (count - 4)));
}

function determineState(masteryScore: number, confidenceScore: number): { state: string; reason?: string } {
  if (confidenceScore < 0.3) {
    return { state: MasteryState.INSUFFICIENT_EVIDENCE, reason: "Confidence score below 0.3 threshold" };
  }
  if (masteryScore >= 0.8) return { state: MasteryState.MASTERED };
  if (masteryScore >= 0.6) return { state: MasteryState.APPROACHING_MASTERY };
  if (masteryScore >= 0.4) return { state: MasteryState.DEVELOPING };
  if (masteryScore >= 0.2) return { state: MasteryState.INTRODUCED };
  return { state: MasteryState.NOT_STARTED };
}

export async function calculateMastery(studentId: string, objectiveId: string) {
  const evidence = await prisma.masteryEvidence.findMany({
    where: { studentId, objectiveId },
  });

  const byType: Record<string, typeof evidence> = {};
  for (const e of evidence) {
    if (!byType[e.evidenceType]) byType[e.evidenceType] = [];
    byType[e.evidenceType].push(e);
  }

  let totalWeightedScore = 0;
  let totalWeight = 0;
  let latestDemonstrated: Date | null = null;
  let officialCount = 0;
  let aiAssistedCount = 0;
  let independentCount = 0;
  let practiceCount = 0;
  let revisionCount = 0;

  for (const [type, items] of Object.entries(byType)) {
    const weight = EVIDENCE_WEIGHTS[type] ?? 0.2;
    for (const item of items) {
      const score = item.score ?? (item.isCorrect === true ? 1 : item.isCorrect === false ? 0 : 0.5);
      totalWeightedScore += score * weight;
      totalWeight += weight;

      if (type === MasteryEvidenceType.OFFICIAL_ASSESSMENT) officialCount++;
      if (type === MasteryEvidenceType.AI_ASSISTED) aiAssistedCount++;
      if (type === MasteryEvidenceType.PRACTICE) practiceCount++;
      if (type === MasteryEvidenceType.REVISION) revisionCount++;
      if (item.isIndependent) independentCount++;

      if (!latestDemonstrated || item.recordedAt > latestDemonstrated) {
        latestDemonstrated = item.recordedAt;
      }
    }
  }

  const masteryScore = totalWeight > 0 ? totalWeightedScore / totalWeight : 0;
  const confidenceScore = sigmoidConfidence(evidence.length);
  const { state, reason } = determineState(masteryScore, confidenceScore);

  let stateChangeReason: string | undefined;
  let previousState: string | undefined;

  const previous = await prisma.masterySnapshot.findFirst({
    where: { studentId, objectiveId },
  });

  if (previous && previous.currentState !== state) {
    previousState = previous.currentState;
    stateChangeReason = reason ?? `State changed from ${previous.currentState} to ${state}`;
  }

  const snapshotData = {
    currentState: state,
    previousState,
    masteryScore,
    confidenceScore,
    evidenceCount: evidence.length,
    independentEvidence: independentCount,
    aiAssistedEvidence: aiAssistedCount,
    officialEvidence: officialCount,
    practiceEvidence: practiceCount,
    revisionEvidence: revisionCount,
    lastDemonstratedAt: latestDemonstrated,
    stateChangedAt: stateChangeReason ? new Date() : previous?.stateChangedAt,
    stateChangeReason,
    calculatedAt: new Date(),
  };

  let snapshot: any;
  if (previous) {
    snapshot = await prisma.masterySnapshot.update({
      where: { id: previous.id },
      data: snapshotData,
    });
  } else {
    snapshot = await prisma.masterySnapshot.create({
      data: { ...snapshotData, studentId, objectiveId },
    });
  }

  return {
    masteryScore,
    confidenceScore,
    currentState: state,
    evidenceCount: evidence.length,
    stateChangeReason,
    snapshot,
  };
}

export async function recordMasteryEvidence(data: {
  studentId: string;
  objectiveId: string;
  evidenceType: string;
  score?: number;
  maxScore?: number;
  confidence?: number;
  source?: string;
  sourceId?: string;
  isIndependent?: boolean;
  isCorrect?: boolean;
  hintCount?: number;
  attemptCount?: number;
  timeSpentSeconds?: number;
  metadata?: Record<string, unknown>;
}) {
  const evidence = await prisma.masteryEvidence.create({
    data: {
      studentId: data.studentId,
      objectiveId: data.objectiveId,
      evidenceType: data.evidenceType,
      score: data.score,
      maxScore: data.maxScore,
      confidence: data.confidence,
      source: data.source,
      sourceId: data.sourceId,
      isIndependent: data.isIndependent ?? true,
      isCorrect: data.isCorrect,
      hintCount: data.hintCount ?? 0,
      attemptCount: data.attemptCount ?? 1,
      timeSpentSeconds: data.timeSpentSeconds,
      metadata: data.metadata as any,
    },
  });

  const mastery = await calculateMastery(data.studentId, data.objectiveId);
  return { evidence, mastery };
}

export async function getMasterySummary(studentId: string) {
  return prisma.masterySnapshot.findMany({
    where: { studentId },
    orderBy: { updatedAt: "desc" },
  });
}

export async function getObjectiveMastery(studentId: string, objectiveId: string) {
  return prisma.masterySnapshot.findFirst({
    where: { studentId, objectiveId },
  });
}
