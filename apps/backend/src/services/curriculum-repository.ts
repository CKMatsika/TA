import prisma from "./database.js";

// ── Curriculum ──────────────────────────────────────────────────────────

export async function listCurricula() {
  return prisma.curriculum.findMany({ include: { educationLevel: true } });
}

export async function getCurriculum(id: string) {
  return prisma.curriculum.findUnique({
    where: { id },
    include: { versions: true, educationLevel: true },
  });
}

export async function createCurriculum(data: { name: string; code: string; description?: string; educationLevelId: string }) {
  return prisma.curriculum.create({ data });
}

export async function updateCurriculum(id: string, data: { name?: string; description?: string }) {
  return prisma.curriculum.update({ where: { id }, data });
}

export async function deleteCurriculum(id: string) {
  return prisma.curriculum.delete({ where: { id } });
}

// ── Curriculum Version ──────────────────────────────────────────────────

export async function listCurriculumVersions(curriculumId: string) {
  return prisma.curriculumVersion.findMany({ where: { curriculumId }, include: { subjects: true } });
}

export async function createCurriculumVersion(data: {
  curriculumId: string;
  version: number;
  label: string;
  description?: string;
  isActive?: boolean;
}) {
  if (data.isActive) {
    await prisma.curriculumVersion.updateMany({
      where: { curriculumId: data.curriculumId, isActive: true },
      data: { isActive: false },
    });
  }
  return prisma.curriculumVersion.create({ data });
}

// ── Education Level ─────────────────────────────────────────────────────

export async function listEducationLevels() {
  return prisma.educationLevel.findMany({ include: { gradeLevel: true } });
}

export async function createEducationLevel(data: { name: string; description?: string }) {
  return prisma.educationLevel.create({ data });
}

// ── Grade Level ─────────────────────────────────────────────────────────

export async function listGradeLevels(educationLevelId: string) {
  return prisma.gradeLevel.findMany({ where: { educationLevelId } });
}

export async function createGradeLevel(data: { name: string; level: number; educationLevelId: string }) {
  return prisma.gradeLevel.create({ data });
}

// ── Subject ─────────────────────────────────────────────────────────────

export async function listSubjects(gradeLevelId?: string, curriculumId?: string) {
  const where: Record<string, unknown> = {};
  if (gradeLevelId) where.gradeLevelId = gradeLevelId;
  if (curriculumId) where.curriculumId = curriculumId;
  return prisma.subject.findMany({ where, include: { gradeLevel: true, units: true } });
}

export async function createSubject(data: { name: string; code: string; gradeLevelId: string; curriculumId?: string }) {
  return prisma.subject.create({ data });
}

// ── Unit ────────────────────────────────────────────────────────────────

export async function listUnits(subjectId: string) {
  return prisma.unit.findMany({ where: { subjectId }, orderBy: { order: "asc" }, include: { topics: true } });
}

export async function createUnit(data: { title: string; description?: string; subjectId: string; order?: number }) {
  return prisma.unit.create({ data });
}

// ── Topic ───────────────────────────────────────────────────────────────

export async function listTopics(unitId: string) {
  return prisma.topic.findMany({ where: { unitId }, include: { subTopics: true } });
}

export async function createTopic(data: { title: string; description?: string; unitId: string }) {
  return prisma.topic.create({ data });
}

// ── Sub Topic ───────────────────────────────────────────────────────────

export async function listSubTopics(topicId: string) {
  return prisma.subTopic.findMany({ where: { topicId }, include: { learningObjectives: true } });
}

export async function createSubTopic(data: { title: string; description?: string; topicId: string }) {
  return prisma.subTopic.create({ data });
}

// ── Learning Objective ──────────────────────────────────────────────────

export async function createLearningObjective(data: { description: string; subTopicId?: string; lessonId?: string; competencyId?: string }) {
  return prisma.learningObjective.create({ data });
}

// ── Competency ──────────────────────────────────────────────────────────

export async function listCompetencies() {
  return prisma.competency.findMany();
}

export async function createCompetency(data: { code: string; name: string; description?: string }) {
  return prisma.competency.create({ data });
}

export async function getFullCurriculumTree(educationLevelId?: string) {
  const curricula = await prisma.curriculum.findMany({
    where: educationLevelId ? { educationLevelId } : undefined,
    include: {
      educationLevel: true,
      versions: {
        include: {
          subjects: {
            include: {
              gradeLevel: true,
              units: {
                include: {
                  topics: {
                    include: {
                      subTopics: {
                        include: { learningObjectives: true },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  });
  return curricula;
}