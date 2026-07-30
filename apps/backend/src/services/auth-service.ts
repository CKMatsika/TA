import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { StringValue } from "ms";
import prisma from "./database.js";

const JWT_SECRET = process.env.JWT_SECRET ?? "teacher-assistant-secret-change-in-production";
const JWT_EXPIRES_IN = (process.env.JWT_EXPIRES_IN ?? "24h") as StringValue;
const REFRESH_SECRET = process.env.REFRESH_SECRET ?? "teacher-assistant-refresh-secret";
const REFRESH_EXPIRES_IN_DAYS = 30;

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
  school: string | null;
}

export interface TokenPayload {
  sub: string;
  email: string;
  role: string;
  name: string;
}

function generateAccessToken(user: AuthUser): string {
  const payload: TokenPayload = { sub: user.id, email: user.email, role: user.role, name: user.name };
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });
}

function generateRefreshToken(): string {
  return require("crypto").randomBytes(40).toString("hex");
}

export async function register(params: {
  name: string;
  email: string;
  password: string;
  role?: string;
  school?: string;
  tenantSlug?: string;
}) {
  const existing = await prisma.teacher.findUnique({ where: { email: params.email } });
  if (existing) throw new Error("Email already registered");

  const passwordHash = await bcrypt.hash(params.password, 12);
  const user = await prisma.teacher.create({
    data: {
      name: params.name,
      email: params.email,
      passwordHash,
      role: (params.role as any) ?? "TEACHER",
      school: params.school,
    },
  });

  let tenant: { id: string; slug: string; name: string } | null = null;
  try {
    if (params.tenantSlug) {
      const t = await prisma.tenant.findUnique({ where: { organizationSlug: params.tenantSlug } });
      if (t && t.status === "ACTIVE") {
        await prisma.tenantMembership.upsert({
          where: { tenantId_userId: { tenantId: t.id, userId: user.id } },
          update: {},
          create: { tenantId: t.id, userId: user.id, role: user.role === "SUPER_ADMIN" || user.role === "PLATFORM_ADMIN" ? "PLATFORM_ADMIN" : "TENANT_ADMIN" },
        });
        tenant = { id: t.id, slug: t.organizationSlug, name: t.organizationName };
      }
    }
  } catch { /* tenant table may not exist yet */ }

  const accessToken = generateAccessToken({ id: user.id, name: user.name, email: user.email, role: user.role, school: user.school });
  const refreshToken = generateRefreshToken();

  await prisma.session.create({
    data: {
      teacherId: user.id,
      refreshToken,
      expiresAt: new Date(Date.now() + REFRESH_EXPIRES_IN_DAYS * 86400000),
    },
  });

  return { user: { id: user.id, name: user.name, email: user.email, role: user.role, school: user.school }, accessToken, refreshToken, tenant };
}

export async function login(params: { email: string; password: string; userAgent?: string; ipAddress?: string }) {
  const user = await prisma.teacher.findUnique({ where: { email: params.email } });
  if (!user || !user.passwordHash) throw new Error("Invalid email or password");

  const valid = await bcrypt.compare(params.password, user.passwordHash);
  if (!valid) throw new Error("Invalid email or password");

  await prisma.teacher.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

  const authUser: AuthUser = { id: user.id, name: user.name, email: user.email, role: user.role, school: user.school };
  const accessToken = generateAccessToken(authUser);
  const refreshToken = generateRefreshToken();

  await prisma.session.create({
    data: {
      teacherId: user.id,
      refreshToken,
      userAgent: params.userAgent,
      ipAddress: params.ipAddress,
      expiresAt: new Date(Date.now() + REFRESH_EXPIRES_IN_DAYS * 86400000),
    },
  });

  let tenant: { id: string; slug: string; name: string } | null = null;
  try {
    const membership = await prisma.tenantMembership.findFirst({
      where: { userId: user.id, isActive: true },
      include: { tenant: { select: { id: true, organizationSlug: true, organizationName: true } } },
    });
    if (membership) tenant = { id: membership.tenant.id, slug: membership.tenant.organizationSlug, name: membership.tenant.organizationName };
  } catch { /* tenant table may not exist yet */ }

  return { user: authUser, accessToken, refreshToken, tenant };
}

export async function refresh(refreshToken: string) {
  const session = await prisma.session.findUnique({
    where: { refreshToken },
    include: { teacher: true },
  });
  if (!session || session.expiresAt < new Date()) {
    if (session) await prisma.session.delete({ where: { id: session.id } });
    throw new Error("Invalid or expired refresh token");
  }

  const user = session.teacher;
  const authUser: AuthUser = { id: user.id, name: user.name, email: user.email, role: user.role, school: user.school };
  const accessToken = generateAccessToken(authUser);

  return { user: authUser, accessToken };
}

export async function logout(refreshToken: string) {
  await prisma.session.deleteMany({ where: { refreshToken } });
}

export async function logoutAll(userId: string) {
  await prisma.session.deleteMany({ where: { teacherId: userId } });
}

export async function getMe(userId: string) {
  const user = await prisma.teacher.findUnique({
    where: { id: userId },
    select: { id: true, name: true, email: true, role: true, school: true, isActive: true, lastLoginAt: true, createdAt: true },
  });
  if (!user) throw new Error("User not found");
  return user;
}

export function verifyToken(token: string): TokenPayload {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
}
