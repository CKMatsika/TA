import rateLimit from "express-rate-limit";
import type { AuthenticatedRequest } from "./auth-middleware.js";

const DEFAULT_WINDOW_MS = 60 * 1000;
const createLimiter = (windowMs: number, max: number, message?: string) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    validate: false,
    message: { error: message ?? "Too many requests, please try again later" },
    keyGenerator: (req) => {
      const auth = (req as AuthenticatedRequest).user;
      return auth ? `${auth.role}:${auth.sub}` : `anonymous:${req.ip}`;
    },
  });

export const anonymousLimiter = createLimiter(DEFAULT_WINDOW_MS, 20, "Anonymous rate limit exceeded");

export const studentLimiter = createLimiter(DEFAULT_WINDOW_MS, 60, "Student rate limit exceeded");

export const parentLimiter = createLimiter(DEFAULT_WINDOW_MS, 120, "Parent rate limit exceeded");

export const specialistLimiter = createLimiter(DEFAULT_WINDOW_MS, 200, "Specialist rate limit exceeded");

export const adminLimiter = createLimiter(DEFAULT_WINDOW_MS, 300, "Admin rate limit exceeded");

export const aiLimiter = createLimiter(DEFAULT_WINDOW_MS, 30, "AI endpoint rate limit exceeded");

export const uploadLimiter = createLimiter(DEFAULT_WINDOW_MS, 10, "Upload rate limit exceeded");

export const authLimiter = createLimiter(15 * 60 * 1000, 5, "Too many login attempts, try again in 15 minutes");

export const strictAiLimiter = createLimiter(DEFAULT_WINDOW_MS, 20, "AI rate limit exceeded");

export function dynamicRateLimiter(req: AuthenticatedRequest, res: any, next: any) {
  if (!req.user) return anonymousLimiter(req, res, next);
  const roleLimiters: Record<string, ReturnType<typeof createLimiter>> = {
    PLATFORM_ADMIN: adminLimiter,
    SUPER_ADMIN: adminLimiter,
    CONTENT_ADMIN: specialistLimiter,
    SUBJECT_SPECIALIST: specialistLimiter,
    TEACHER: specialistLimiter,
    PARENT_GUARDIAN: parentLimiter,
    STUDENT: studentLimiter,
  };
  const limiter = roleLimiters[req.user.role] ?? studentLimiter;
  return limiter(req, res, next);
}
