import prisma from "./database.js";

export async function getDashboard(parentProfileId: string) {
  const profile = await prisma.parentGuardianProfile.findUnique({
    where: { id: parentProfileId },
    include: {
      household: true,
      children: {
        include: {
          studentProfile: {
            include: {
              academicProfile: { include: { level: true, curriculum: true } },
              enrolledSubjects: { include: { subject: true, syllabus: true } },
              lessonProgress: { orderBy: { updatedAt: "desc" } },
              streaks: { orderBy: { createdAt: "desc" }, take: 1 },
              pointTransactions: { orderBy: { createdAt: "desc" }, take: 5 },
              learnerProfile: true,
            },
          },
        },
      },
    },
  });
  if (!profile) throw new Error("Parent profile not found");

  const childrenSummary = profile.children.map((rel) => {
    const s = rel.studentProfile;
    const totalLessons = s.lessonProgress.length;
    const mastered = s.lessonProgress.filter((lp) => lp.mastered).length;
    return {
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      preferredName: s.preferredName,
      username: s.username,
      level: s.academicProfile?.level?.name ?? null,
      curriculum: s.academicProfile?.curriculum?.name ?? null,
      subjects: s.enrolledSubjects.map((e) => ({ id: e.subject.id, name: e.subject.name })),
      progress: {
        totalLessons,
        mastered,
        completionPercent: totalLessons > 0 ? Math.round((mastered / totalLessons) * 100) : 0,
      },
      streak: s.streaks[0] ? { count: s.streaks[0].count, streakType: s.streaks[0].streakType } : null,
      recentPoints: s.pointTransactions.slice(0, 3),
    };
  });

  return {
    household: profile.household,
    emailVerified: profile.emailVerified,
    mobileVerified: profile.mobileVerified,
    children: childrenSummary,
  };
}

export async function getChildDetail(studentProfileId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { id: studentProfileId },
    include: {
      academicProfile: {
        include: { curriculum: true, programme: true, level: true, school: true, province: true, district: true },
      },
      enrolledSubjects: { include: { subject: true, syllabus: true } },
      lessonProgress: { orderBy: { updatedAt: "desc" } },
      learnerProfile: true,
      streaks: { orderBy: { createdAt: "desc" } },
      pointTransactions: { orderBy: { createdAt: "desc" }, take: 20 },
      studentAchievements: { include: { achievement: true, badge: true } },
      flashcardReviews: { orderBy: { updatedAt: "desc" }, take: 10 },
      quizAttempts: { orderBy: { createdAt: "desc" }, take: 10 },
      homeworkSessions: { orderBy: { createdAt: "desc" }, take: 5 },
      subjectMastery: true,
      topicMastery: true,
    },
  });
  if (!student) throw new Error("Student not found");
  return student;
}

export async function getParentGuidance(studentProfileId: string) {
  return prisma.parentGuidance.findMany({
    where: { studentId: studentProfileId },
    orderBy: { createdAt: "desc" },
  });
}

export async function createGuidance(params: {
  studentProfileId: string;
  guidanceText: string;
  summaryText?: string;
  focusArea?: string;
  homeActivity?: string;
  questionPrompts?: string;
}) {
  return prisma.parentGuidance.create({
    data: {
      studentId: params.studentProfileId,
      guidanceText: params.guidanceText,
      summaryText: params.summaryText ?? null,
      focusArea: params.focusArea ?? null,
      homeActivity: params.homeActivity ?? null,
      questionPrompts: params.questionPrompts ?? null,
    },
  });
}
