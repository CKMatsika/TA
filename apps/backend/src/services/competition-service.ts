import prisma from "./database.js";

export async function createCompetition(params: {
  name: string;
  description?: string;
  scope: string;
  startDate: string;
  endDate: string;
  curriculumId?: string;
  levelId?: string;
  subjectId?: string;
  provinceId?: string;
  districtId?: string;
  schoolId?: string;
  eligibility?: string;
  rankingMethod?: string;
  terms?: string;
}) {
  return prisma.competition.create({
    data: {
      name: params.name,
      description: params.description ?? null,
      scope: params.scope as any,
      startDate: new Date(params.startDate),
      endDate: new Date(params.endDate),
      curriculumId: params.curriculumId ?? null,
      levelId: params.levelId ?? null,
      subjectId: params.subjectId ?? null,
      provinceId: params.provinceId ?? null,
      districtId: params.districtId ?? null,
      schoolId: params.schoolId ?? null,
      eligibility: params.eligibility ?? null,
      rankingMethod: params.rankingMethod ?? null,
      terms: params.terms ?? null,
    },
  });
}

export async function listCompetitions(filters?: {
  scope?: string;
  subjectId?: string;
  levelId?: string;
  status?: string;
}) {
  const where: any = {};
  if (filters?.scope) where.scope = filters.scope as any;
  if (filters?.subjectId) where.subjectId = filters.subjectId;
  if (filters?.levelId) where.levelId = filters.levelId;
  if (filters?.status) where.status = filters.status;

  return prisma.competition.findMany({
    where,
    include: { _count: { select: { entries: true } } },
    orderBy: { startDate: "desc" },
  });
}

export async function getCompetition(id: string) {
  const competition = await prisma.competition.findUnique({
    where: { id },
    include: {
      entries: {
        orderBy: { score: "desc" },
        include: { student: { select: { id: true, firstName: true, lastName: true, username: true } } },
      },
      awards: { include: { recipients: { include: { student: { select: { id: true, firstName: true, lastName: true } } } } } },
    },
  });
  if (!competition) throw new Error("Competition not found");
  return competition;
}

export async function enterCompetition(competitionId: string, studentProfileId: string) {
  const existing = await prisma.competitionEntry.findUnique({
    where: { competitionId_studentId: { competitionId, studentId: studentProfileId } },
  });
  if (existing) throw new Error("Already entered this competition");

  return prisma.competitionEntry.create({
    data: { competitionId, studentId: studentProfileId },
  });
}

export async function submitEntry(params: {
  competitionId: string;
  studentProfileId: string;
  score: number;
  attemptData?: string;
}) {
  const entry = await prisma.competitionEntry.findUnique({
    where: { competitionId_studentId: { competitionId: params.competitionId, studentId: params.studentProfileId } },
  });
  if (!entry) throw new Error("Entry not found — must enter competition first");

  const rank = await prisma.competitionEntry.count({
    where: { competitionId: params.competitionId, score: { gt: params.score } },
  });

  return prisma.competitionEntry.update({
    where: { competitionId_studentId: { competitionId: params.competitionId, studentId: params.studentProfileId } },
    data: { score: params.score, rank: rank + 1, attemptData: params.attemptData ?? null },
  });
}

export async function createAward(params: {
  competitionId: string;
  name: string;
  description?: string;
  position?: number;
  certificateUrl?: string;
}) {
  return prisma.award.create({
    data: {
      competitionId: params.competitionId,
      name: params.name,
      description: params.description ?? null,
      position: params.position ?? null,
      certificateUrl: params.certificateUrl ?? null,
    },
  });
}

export async function assignAward(awardId: string, studentProfileId: string) {
  return prisma.awardRecipient.create({
    data: { awardId, studentId: studentProfileId },
  });
}

export async function getStudentAwards(studentProfileId: string) {
  return prisma.awardRecipient.findMany({
    where: { studentId: studentProfileId },
    include: { award: { include: { competition: true } } },
    orderBy: { awardedAt: "desc" },
  });
}
