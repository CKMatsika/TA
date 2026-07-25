import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { StringValue } from "ms";
import prisma from "./database.js";
import crypto from "crypto";

const JWT_SECRET = process.env.JWT_SECRET ?? "teacher-assistant-secret-change-in-production";
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN ?? "24h") as StringValue;

export async function registerParent(params: {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  mobile?: string;
  relationshipToChild?: string;
  country?: string;
  language?: string;
  preferredContact?: string;
  agreedToTerms: boolean;
  agreedToPrivacy: boolean;
}) {
  const existing = await prisma.teacher.findUnique({ where: { email: params.email } });
  if (existing) throw new Error("Email already registered");

  const passwordHash = await bcrypt.hash(params.password, 12);
  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationExpiry = new Date(Date.now() + 24 * 3600000);

  const user = await prisma.teacher.create({
    data: {
      name: `${params.firstName} ${params.lastName}`,
      email: params.email,
      passwordHash,
      role: "PARENT_GUARDIAN",
    },
  });

  const household = await prisma.household.create({
    data: {
      name: `${params.lastName} Household`,
      country: params.country ?? "Zimbabwe",
      language: params.language ?? "en",
    },
  });

  const profile = await prisma.parentGuardianProfile.create({
    data: {
      householdId: household.id,
      userId: user.id,
      relationshipToChild: (params.relationshipToChild as any) ?? "GUARDIAN",
      isPrimary: true,
      emailVerified: false,
      mobileVerified: false,
      preferredContact: (params.preferredContact as any) ?? "EMAIL",
      termsAccepted: params.agreedToTerms,
      privacyConsented: params.agreedToPrivacy,
      verificationToken,
      verificationExpiry,
    },
  });

  const accessToken = jwt.sign(
    { sub: user.id, email: user.email, role: user.role, name: user.name },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  return {
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
    profile: { id: profile.id, householdId: household.id },
    accessToken,
    verificationToken,
  };
}

export async function verifyEmail(token: string) {
  const profile = await prisma.parentGuardianProfile.findFirst({
    where: { verificationToken: token, verificationExpiry: { gte: new Date() } },
  });
  if (!profile) throw new Error("Invalid or expired verification token");

  await prisma.parentGuardianProfile.update({
    where: { id: profile.id },
    data: { emailVerified: true, verificationToken: null, verificationExpiry: null },
  });

  return { verified: true };
}

export async function resendVerification(userId: string) {
  const profile = await prisma.parentGuardianProfile.findUnique({ where: { userId } });
  if (!profile) throw new Error("Parent profile not found");
  if (profile.emailVerified) throw new Error("Email already verified");

  const verificationToken = crypto.randomBytes(32).toString("hex");
  const verificationExpiry = new Date(Date.now() + 24 * 3600000);

  await prisma.parentGuardianProfile.update({
    where: { userId },
    data: { verificationToken, verificationExpiry },
  });

  return { verificationToken };
}

export async function getParentProfile(userId: string) {
  const profile = await prisma.parentGuardianProfile.findUnique({
    where: { userId },
    include: {
      household: true,
      children: {
        include: {
          studentProfile: {
            include: {
              academicProfile: { include: { level: true, curriculum: true } },
              enrolledSubjects: { include: { subject: true, syllabus: true } },
            },
          },
        },
      },
    },
  });
  if (!profile) throw new Error("Parent profile not found");
  return profile;
}

export async function getChildren(parentProfileId: string) {
  const relationships = await prisma.parentChildRelationship.findMany({
    where: { parentProfileId },
    include: {
      studentProfile: {
        include: {
          academicProfile: { include: { level: true, curriculum: true } },
          enrolledSubjects: { include: { subject: true } },
          credentials: { select: { username: true, forceChange: true } },
        },
      },
    },
  });
  return relationships.map((r) => ({
    relationship: r.relationship,
    isApproved: r.isApproved,
    ...r.studentProfile,
  }));
}

export async function addChildToParent(parentProfileId: string, studentProfileId: string, relationship?: string) {
  const existing = await prisma.parentChildRelationship.findUnique({
    where: { parentProfileId_studentId: { parentProfileId, studentId: studentProfileId } },
  });
  if (existing) throw new Error("Child already linked to this parent");

  return prisma.parentChildRelationship.create({
    data: {
      parentProfileId,
      studentId: studentProfileId,
      relationship: (relationship as any) ?? "GUARDIAN",
      isApproved: true,
      approvedAt: new Date(),
    },
  });
}
