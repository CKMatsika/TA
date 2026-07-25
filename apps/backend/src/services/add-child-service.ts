import prisma from "./database.js";
import crypto from "crypto";

interface StepResult {
  step: number;
  studentProfileId: string;
  nextStep: number;
  completed: boolean;
  academicProfileId?: string;
  schoolPending?: boolean;
  userId?: string;
}

export async function step1PersonalInfo(params: {
  parentProfileId: string;
  householdId: string;
  firstName: string;
  lastName: string;
  preferredName?: string;
  dateOfBirth?: string;
  language?: string;
}): Promise<StepResult> {
  const slug = `${params.firstName.toLowerCase()}.${params.lastName.toLowerCase()}`;
  const randomSuffix = crypto.randomInt(1000, 9999);
  const username = `${slug}.${randomSuffix}`;
  const email = `${username}@student.ta.app`;

  const user = await prisma.teacher.create({
    data: {
      name: `${params.firstName} ${params.lastName}`,
      email,
      role: "STUDENT",
    },
  });

  const student = await prisma.studentProfile.create({
    data: {
      householdId: params.householdId,
      userId: user.id,
      firstName: params.firstName,
      lastName: params.lastName,
      preferredName: params.preferredName,
      dateOfBirth: params.dateOfBirth ? new Date(params.dateOfBirth) : null,
      language: params.language ?? "en",
      username,
    },
  });

  return { step: 1, studentProfileId: student.id, nextStep: 2, completed: false, userId: user.id };
}

export async function step2AcademicLevel(params: {
  studentProfileId: string;
  curriculumAuthorityId: string;
  curriculumFrameworkId: string;
  programmeId?: string;
  levelId: string;
}) {
  const student = await prisma.studentProfile.findUnique({ where: { id: params.studentProfileId } });
  if (!student) throw new Error("Student not found — complete step 1 first");

  const profile = await prisma.childAcademicProfile.create({
    data: {
      studentId: params.studentProfileId,
      curriculumId: params.curriculumAuthorityId,
      programmeId: params.programmeId ?? null,
      levelId: params.levelId,
    },
  });

  return { step: 2, studentProfileId: params.studentProfileId, nextStep: 3, completed: false, academicProfileId: profile.id };
}

export async function step3SubjectEnrolment(params: {
  studentProfileId: string;
  enrolments: { subjectId: string; syllabusId?: string }[];
}) {
  await prisma.studentSubjectEnrolment.deleteMany({ where: { studentId: params.studentProfileId } });

  for (const e of params.enrolments) {
    await prisma.studentSubjectEnrolment.create({
      data: {
        studentId: params.studentProfileId,
        subjectId: e.subjectId,
        syllabusId: e.syllabusId ?? null,
        isActive: true,
      },
    });
  }

  return { step: 3, studentProfileId: params.studentProfileId, nextStep: 4, completed: false };
}

export async function step4SchoolInfo(params: {
  studentProfileId: string;
  schoolId?: string;
  country?: string;
  provinceId?: string;
  districtId?: string;
}) {
  const student = await prisma.studentProfile.findUnique({ where: { id: params.studentProfileId } });
  if (!student) throw new Error("Student not found");

  const academic = await prisma.childAcademicProfile.findUnique({ where: { studentId: params.studentProfileId } });
  if (!academic) throw new Error("Complete step 2 first");

  await prisma.childAcademicProfile.update({
    where: { studentId: params.studentProfileId },
    data: {
      schoolId: params.schoolId ?? null,
      country: params.country ?? "Zimbabwe",
      provinceId: params.provinceId ?? null,
      districtId: params.districtId ?? null,
    },
  });

  return { step: 4, studentProfileId: params.studentProfileId, nextStep: 5, completed: false };
}

export async function submitPendingSchool(params: {
  studentProfileId: string;
  schoolName: string;
  countryId?: string;
  provinceId?: string;
  districtId?: string;
  notes?: string;
}) {
  await prisma.pendingSchoolSubmission.create({
    data: {
      submittedName: params.schoolName,
      submittedBy: params.studentProfileId,
      countryId: params.countryId ?? null,
      provinceId: params.provinceId ?? null,
      districtId: params.districtId ?? null,
      notes: params.notes,
    },
  });

  return { step: 4, studentProfileId: params.studentProfileId, nextStep: 5, completed: false, schoolPending: true };
}

export async function step5Consent(params: {
  parentProfileId: string;
  studentProfileId: string;
  consentType: string;
  granted: boolean;
  consentVersion?: string;
}) {
  await prisma.consentRecord.create({
    data: {
      parentProfileId: params.parentProfileId,
      studentId: params.studentProfileId,
      consentType: params.consentType,
      granted: params.granted,
      grantedAt: params.granted ? new Date() : null,
      consentVersion: params.consentVersion ?? "1.0",
    },
  });

  return { step: 5, studentProfileId: params.studentProfileId, nextStep: 6, completed: false };
}

export async function step6Credentials(params: {
  studentProfileId: string;
  username: string;
  temporaryPin: string;
}) {
  const existing = await prisma.studentCredential.findUnique({ where: { username: params.username } });
  if (existing) throw new Error("Username already taken");

  const student = await prisma.studentProfile.findUnique({ where: { id: params.studentProfileId } });
  if (!student) throw new Error("Student not found");

  await prisma.studentCredential.create({
    data: {
      studentId: params.studentProfileId,
      username: params.username,
      temporaryPin: params.temporaryPin,
      forceChange: true,
    },
  });

  await prisma.studentProfile.update({
    where: { id: params.studentProfileId },
    data: { username: params.username },
  });

  return { step: 6, studentProfileId: params.studentProfileId, nextStep: 7, completed: false };
}

export async function step7Preferences(params: {
  studentProfileId: string;
  learningStyle?: string;
  difficultyPreference?: string;
  dailyGoalMinutes?: number;
  subjects?: string[];
}) {
  const existing = await prisma.learnerProfile.findUnique({ where: { studentId: params.studentProfileId } });
  if (existing) {
    await prisma.learnerProfile.update({
      where: { studentId: params.studentProfileId },
      data: {
        learningStyle: params.learningStyle ?? existing.learningStyle,
        difficultyPreference: params.difficultyPreference ?? existing.difficultyPreference,
        dailyGoalMinutes: params.dailyGoalMinutes ?? existing.dailyGoalMinutes,
      },
    });
  } else {
    await prisma.learnerProfile.create({
      data: {
        studentId: params.studentProfileId,
        learningStyle: params.learningStyle ?? null,
        difficultyPreference: params.difficultyPreference ?? null,
        dailyGoalMinutes: params.dailyGoalMinutes ?? null,
      },
    });
  }

  return { step: 7, studentProfileId: params.studentProfileId, nextStep: 8, completed: false };
}

export async function step8Confirm(params: {
  studentProfileId: string;
  parentProfileId: string;
  relationship: string;
}) {
  const student = await prisma.studentProfile.findUnique({ where: { id: params.studentProfileId } });
  if (!student) throw new Error("Student not found");

  const academic = await prisma.childAcademicProfile.findUnique({ where: { studentId: params.studentProfileId } });
  if (!academic) throw new Error("Step 2 not completed");
  const subjects = await prisma.studentSubjectEnrolment.count({ where: { studentId: params.studentProfileId } });
  if (subjects === 0) throw new Error("Step 3 not completed — at least one subject required");
  const credential = await prisma.studentCredential.findFirst({ where: { studentId: params.studentProfileId } });
  if (!credential) throw new Error("Step 6 not completed");
  const consent = await prisma.consentRecord.findFirst({ where: { studentId: params.studentProfileId } });
  if (!consent) throw new Error("Step 5 not completed");

  await prisma.parentChildRelationship.create({
    data: {
      parentProfileId: params.parentProfileId,
      studentId: params.studentProfileId,
      relationship: params.relationship as any,
      isApproved: true,
      approvedAt: new Date(),
    },
  });

  return { step: 8, studentProfileId: params.studentProfileId, nextStep: null, completed: true };
}

export async function getWizardProgress(studentProfileId: string) {
  const student = await prisma.studentProfile.findUnique({
    where: { id: studentProfileId },
    include: {
      academicProfile: true,
      enrolledSubjects: true,
      credentials: true,
      learnerProfile: true,
    },
  });
  if (!student) throw new Error("Student not found");

  const steps = {
    1: { completed: true, data: { firstName: student.firstName, lastName: student.lastName, preferredName: student.preferredName, dateOfBirth: student.dateOfBirth, language: student.language } },
    2: { completed: !!student.academicProfile, data: student.academicProfile },
    3: { completed: student.enrolledSubjects.length > 0, data: student.enrolledSubjects },
    4: { completed: !!(student.academicProfile?.schoolId || student.academicProfile?.provinceId), data: { schoolId: student.academicProfile?.schoolId, provinceId: student.academicProfile?.provinceId, districtId: student.academicProfile?.districtId } },
    5: { completed: false, data: null },
    6: { completed: !!student.credentials, data: student.credentials ? { username: student.credentials[0]?.username, forceChange: student.credentials[0]?.forceChange } : null },
    7: { completed: !!student.learnerProfile, data: student.learnerProfile },
    8: { completed: false, data: null },
  };

  const lastCompleted = Math.max(...Object.entries(steps).filter(([, v]) => v.completed).map(([k]) => parseInt(k)), 0);
  return { studentProfileId, steps, lastCompleted, nextStep: lastCompleted + 1 };
}
