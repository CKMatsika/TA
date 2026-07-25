import prisma from "./database.js";

const PASS_THRESHOLD_BEGINNER = 60;
const PASS_THRESHOLD_INTERMEDIATE = 70;
const PASS_THRESHOLD_ADVANCED = 80;

export async function getOrCreateProgression(studentProfileId: string, lessonId: string) {
  let prog = await prisma.lessonProgression.findUnique({
    where: { studentId_lessonId: { studentId: studentProfileId, lessonId } },
  });
  if (!prog) {
    prog = await prisma.lessonProgression.create({
      data: { studentId: studentProfileId, lessonId, state: "AVAILABLE", startedAt: new Date() },
    });
  }
  return prog;
}

export async function startLesson(studentProfileId: string, lessonId: string) {
  const prog = await getOrCreateProgression(studentProfileId, lessonId);
  if (prog.state === "LOCKED") throw new Error("Lesson is locked — complete prerequisites first");
  if (prog.state === "MASTERED") throw new Error("Lesson already mastered");

  if (prog.state === "NOT_STARTED" || prog.state === "AVAILABLE") {
    return prisma.lessonProgression.update({
      where: { studentId_lessonId: { studentId: studentProfileId, lessonId } },
      data: { state: "IN_PROGRESS", startedAt: new Date() },
    });
  }
  return prog;
}

export async function recordQuizAttempt(params: {
  studentProfileId: string;
  lessonId: string;
  quizLevel: "BEGINNER" | "INTERMEDIATE" | "ADVANCED";
  score: number;
  totalMarks: number;
  answers?: string;
}) {
  const percentage = (params.score / params.totalMarks) * 100;
  const threshold = params.quizLevel === "BEGINNER" ? PASS_THRESHOLD_BEGINNER
    : params.quizLevel === "INTERMEDIATE" ? PASS_THRESHOLD_INTERMEDIATE
    : PASS_THRESHOLD_ADVANCED;
  const passed = percentage >= threshold;

  const prog = await getOrCreateProgression(params.studentProfileId, params.lessonId);
  if (prog.state === "LOCKED") throw new Error("Lesson is locked");
  if (prog.state === "MASTERED") throw new Error("Lesson already mastered");

  const updates: any = {};
  if (params.quizLevel === "BEGINNER") {
    updates.beginnerPassed = passed || prog.beginnerPassed;
    updates.state = passed && !prog.beginnerPassed ? "BEGINNER_PASSED" : prog.state;
  } else if (params.quizLevel === "INTERMEDIATE") {
    if (!prog.beginnerPassed) throw new Error("Must pass BEGINNER level first");
    updates.intermediatePassed = passed || prog.intermediatePassed;
    updates.state = passed && !prog.intermediatePassed ? "INTERMEDIATE_PASSED" : prog.state;
  } else {
    if (!prog.intermediatePassed) throw new Error("Must pass INTERMEDIATE level first");
    updates.advancedPassed = passed || prog.advancedPassed;
    if (passed && !prog.advancedPassed) {
      updates.state = "ADVANCED_PASSED";
      updates.mastered = true;
      updates.masteryScore = percentage;
      updates.completedAt = new Date();
    }
  }

  await prisma.lessonProgression.update({
    where: { studentId_lessonId: { studentId: params.studentProfileId, lessonId: params.lessonId } },
    data: updates,
  });

  return { lessonId: params.lessonId, quizLevel: params.quizLevel, percentage, passed, threshold };
}

export async function getStudentProgression(studentProfileId: string, subjectId?: string) {
  const where: any = { studentId: studentProfileId };
  const progressions = await prisma.lessonProgression.findMany({
    where,
    orderBy: { updatedAt: "desc" },
  });
  return progressions;
}

export async function unlockNextLesson(studentProfileId: string, currentLessonId: string, nextLessonId: string) {
  const current = await prisma.lessonProgression.findUnique({
    where: { studentId_lessonId: { studentId: studentProfileId, lessonId: currentLessonId } },
  });
  if (!current || !current.mastered) throw new Error("Current lesson not mastered yet");

  const existing = await prisma.lessonProgression.findUnique({
    where: { studentId_lessonId: { studentId: studentProfileId, lessonId: nextLessonId } },
  });
  if (existing) {
    if (existing.state === "LOCKED") {
      return prisma.lessonProgression.update({
        where: { studentId_lessonId: { studentId: studentProfileId, lessonId: nextLessonId } },
        data: { state: "AVAILABLE" },
      });
    }
    return existing;
  }

  return prisma.lessonProgression.create({
    data: { studentId: studentProfileId, lessonId: nextLessonId, state: "AVAILABLE" },
  });
}

export async function getSubjectProgress(studentProfileId: string, subjectId: string) {
  const progressions = await prisma.lessonProgression.findMany({
    where: { studentId: studentProfileId },
    orderBy: { updatedAt: "desc" },
  });

  const total = progressions.length;
  const mastered = progressions.filter((p) => p.mastered).length;
  const inProgress = progressions.filter((p) => p.state === "IN_PROGRESS" || p.state.endsWith("_PASSED")).length;

  return {
    studentProfileId,
    subjectId,
    totalLessons: total,
    mastered,
    inProgress,
    notStarted: total - mastered - inProgress,
    completionPercent: total > 0 ? Math.round((mastered / total) * 100) : 0,
    progressions,
  };
}
