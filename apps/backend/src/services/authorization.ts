import prisma from "./database.js";
import type { TokenPayload } from "./auth-service.js";

export class AuthorizationError extends Error {
  statusCode: number;
  constructor(message: string) {
    super(message);
    this.name = "AuthorizationError";
    this.statusCode = 403;
  }
}

export function isAdmin(user: TokenPayload): boolean {
  return user.role === "PLATFORM_ADMIN" || user.role === "SUPER_ADMIN";
}

export function isParent(user: TokenPayload): boolean {
  return user.role === "PARENT_GUARDIAN";
}

export function isStudent(user: TokenPayload): boolean {
  return user.role === "STUDENT";
}

export async function assertCanAccessStudent(user: TokenPayload, studentId: string): Promise<void> {
  if (isAdmin(user)) return;

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this student's data");
}

export async function assertCanAccessHousehold(user: TokenPayload, householdId: string): Promise<void> {
  if (isAdmin(user)) return;

  const parentProfile = await prisma.parentGuardianProfile.findUnique({
    where: { userId: user.sub },
  });
  if (parentProfile && parentProfile.householdId === householdId) return;

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.householdId === householdId) return;

  throw new AuthorizationError("Access denied: you do not have permission to access this household's data");
}

export async function assertCanAccessConversation(user: TokenPayload, conversationId: string): Promise<void> {
  if (isAdmin(user)) return;

  const conversation = await prisma.tutorConversation.findUnique({
    where: { id: conversationId },
    select: { studentId: true },
  });
  if (!conversation) throw new AuthorizationError("Conversation not found");

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === conversation.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: conversation.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this conversation");
}

export async function assertCanAccessWritingSession(user: TokenPayload, sessionId: string): Promise<void> {
  if (isAdmin(user)) return;

  const session = await prisma.writingSession.findUnique({
    where: { id: sessionId },
    select: { studentId: true },
  });
  if (!session) throw new AuthorizationError("Writing session not found");

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === session.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: session.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this writing session");
}

export async function assertCanAccessRevisionPlan(user: TokenPayload, planId: string): Promise<void> {
  if (isAdmin(user)) return;

  const plan = await prisma.revisionPlan.findUnique({
    where: { id: planId },
    select: { studentId: true },
  });
  if (!plan) throw new AuthorizationError("Revision plan not found");

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === plan.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: plan.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this revision plan");
}

export async function assertCanAccessOcrJob(user: TokenPayload, jobId: string): Promise<void> {
  if (isAdmin(user)) return;

  const job = await prisma.oCRProcessingJob.findUnique({
    where: { id: jobId },
    select: { studentId: true },
  });
  if (!job) throw new AuthorizationError("OCR job not found");

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === job.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: job.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this OCR job");
}

export async function assertCanAccessAudioJob(user: TokenPayload, jobId: string): Promise<void> {
  if (isAdmin(user)) return;

  const job = await prisma.audioGenerationJob.findUnique({
    where: { id: jobId },
    select: { studentId: true },
  });
  if (!job) throw new AuthorizationError("Audio job not found");

  if (!job.studentId) return;

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === job.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: job.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this audio job");
}

export async function assertCanAccessRemediationPlan(user: TokenPayload, planId: string): Promise<void> {
  if (isAdmin(user)) return;

  const plan = await prisma.remediationPlan.findUnique({
    where: { id: planId },
    select: { studentId: true },
  });
  if (!plan) throw new AuthorizationError("Remediation plan not found");

  const studentProfile = await prisma.studentProfile.findUnique({
    where: { userId: user.sub },
  });
  if (studentProfile && studentProfile.id === plan.studentId) return;

  if (isParent(user)) {
    const parentProfile = await prisma.parentGuardianProfile.findUnique({
      where: { userId: user.sub },
    });
    if (parentProfile) {
      const relationship = await prisma.parentChildRelationship.findFirst({
        where: { parentProfileId: parentProfile.id, studentId: plan.studentId },
      });
      if (relationship) return;
    }
  }

  throw new AuthorizationError("Access denied: you do not have permission to access this remediation plan");
}

export async function assertCanAccessParentGuidanceReport(user: TokenPayload, reportId: string): Promise<void> {
  if (isAdmin(user)) return;

  const report = await prisma.parentGuidanceReport.findUnique({
    where: { id: reportId },
    select: { householdId: true, studentId: true },
  });
  if (!report) throw new AuthorizationError("Parent guidance report not found");

  await assertCanAccessHousehold(user, report.householdId);
}

export async function assertCanAccessModerationCase(user: TokenPayload, _caseId: string): Promise<void> {
  if (isAdmin(user)) return;

  throw new AuthorizationError("Access denied: only admins can access moderation cases");
}
