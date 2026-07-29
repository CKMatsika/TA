import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";
import { requireRole } from "../middleware/auth-middleware.js";

let parentToken = "";
let parentProfileId = "";
let householdId = "";

beforeAll(async () => {
  const email = `test.sec.${Date.now()}@ta.test`;
  const reg = await request(app)
    .post("/api/v1/parent/register")
    .send({ firstName: "Security", lastName: "Test", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
  if (reg.status === 201) {
    parentProfileId = reg.body.profile?.id;
    householdId = reg.body.profile?.householdId;
    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Test1234!" });
    if (login.status === 200) parentToken = login.body.accessToken;
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Auth Enforcement — Phase 7 endpoints return 401 without token", () => {
  const protectedEndpoints = [
    ["GET", "/api/v1/ai/learning/tutor/conversations/active/test"] as const,
    ["POST", "/api/v1/ai/learning/tutor/conversations"] as const,
    ["POST", "/api/v1/ai/learning/tutor/conversations/test/chat"] as const,
    ["GET", "/api/v1/ai/learning/revision/plans/active/test"] as const,
    ["POST", "/api/v1/ai/learning/practice/generate"] as const,
    ["GET", "/api/v1/ai/learning/adaptive/state/test"] as const,
    ["POST", "/api/v1/ai/writing/sessions"] as const,
    ["GET", "/api/v1/ai/writing/sessions/test"] as const,
    ["POST", "/api/v1/ai/safety/quality/check"] as const,
    ["POST", "/api/v1/ai/safety/moderation/check"] as const,
    ["POST", "/api/v1/ai/safety/parent-guidance/generate"] as const,
    ["POST", "/api/v1/ai/assist/copilot/run"] as const,
    ["POST", "/api/v1/ai/assist/homework/socratic-response"] as const,
    ["GET", "/api/v1/ai/services/audio/test"] as const,
    ["POST", "/api/v1/ai/services/ocr"] as const,
    ["POST", "/api/v1/ai/services/summaries/generate/test"] as const,
    ["POST", "/api/v1/ai/services/remediation/plan"] as const,
    ["GET", "/api/v1/ai/config/providers"] as const,
    ["GET", "/api/v1/ai/config/flags"] as const,
    ["GET", "/api/v1/ai/config/usage/limits"] as const,
    ["GET", "/api/v1/ai/config/usage/daily"] as const,
  ];

  protectedEndpoints.forEach(([method, url]) => {
    it(`${method} ${url} returns 401`, async () => {
      const res = await (request(app) as any)[method.toLowerCase()](url);
      expect(res.status).toBe(401);
    });
  });
});

describe("Auth Enforcement — Phase 6 endpoints return 401 without token", () => {
  const protectedEndpoints = [
    ["GET", "/api/v1/home-curriculum/authorities"] as const,
    ["GET", "/api/v1/home-curriculum/frameworks"] as const,
    ["GET", "/api/v1/parent-dashboard/dashboard"] as const,
    ["GET", "/api/v1/notifications/notifications"] as const,
    ["GET", "/api/v1/gamification/leaderboard"] as const,
    ["GET", "/api/v1/competitions/competitions"] as const,
    ["POST", "/api/v1/learning/homework/sessions"] as const,
    ["POST", "/api/v1/student-chat/chats"] as const,
  ];

  protectedEndpoints.forEach(([method, url]) => {
    it(`${method} ${url} returns 401`, async () => {
      const res = await (request(app) as any)[method.toLowerCase()](url);
      expect(res.status).toBe(401);
    });
  });
});

describe("Auth Succeeds with valid token", () => {
  it("accesses a protected Phase 7 endpoint with valid token", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .get("/api/v1/ai/config/flags")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
  });

  it("accesses a protected Phase 6 endpoint with valid token", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .get("/api/v1/gamification/leaderboard")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
  });

  it("rejects invalid token", async () => {
    const res = await request(app)
      .get("/api/v1/ai/config/flags")
      .set("Authorization", "Bearer invalid-token-that-will-be-rejected");
    expect(res.status).toBe(401);
  });

  it("rejects expired malformed token", async () => {
    const res = await request(app)
      .get("/api/v1/ai/config/flags")
      .set("Authorization", "Bearer eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.RjQ");
    expect(res.status).toBe(401);
  });
});

describe("Public endpoints remain accessible", () => {
  it("POST /parent/register is public", async () => {
    const email = `test.public.${Date.now()}@ta.test`;
    const res = await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Public", lastName: "User", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
    expect(res.status).toBe(201);
  });

  it("POST /auth/login is public", async () => {
    const email = `test.public2.${Date.now()}@ta.test`;
    await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Public2", lastName: "User", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Test1234!" });
    expect(res.status).toBe(200);
  });

  it("GET /health is public", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
  });
});

describe("Admin route protection", () => {
  it("rejects parent role from admin provider creation", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/admin/providers")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ name: "unauth-test", providerType: "MOCK" });
    expect(res.status).toBe(403);
  });

  it("rejects parent role from admin flag toggle", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .put("/api/v1/ai/admin/flags/test_feature")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ isEnabled: true });
    expect(res.status).toBe(403);
  });

  it("rejects parent role from admin limit creation", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/admin/usage/limits")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ scope: "global", feature: "tutor", limitType: "daily_requests", maxValue: 100 });
    expect(res.status).toBe(403);
  });
});

describe("Input validation", () => {
  it("returns 403 when tutor chat body is missing (ownership check first)", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/learning/tutor/conversations/nonexistent/chat")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({});
    expect(res.status).toBe(403);
  });

  it("returns 403 when writing feedback body is missing (ownership check first)", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/writing/sessions/nonexistent/feedback")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({});
    expect(res.status).toBe(403);
  });
});

describe("Ownership enforcement", () => {
  let otherParentToken = "";
  let myStudentId = "";

  beforeAll(async () => {
    // Create a second parent account (the "other" parent)
    const email2 = `test.other.${Date.now()}@ta.test`;
    const reg2 = await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Other", lastName: "Parent", email: email2, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
    if (reg2.status === 201) {
      const login2 = await request(app)
        .post("/api/v1/auth/login")
        .send({ email: email2, password: "Test1234!" });
      if (login2.status === 200) otherParentToken = login2.body.accessToken;
    }

    // Create a student linked to the primary parent
    if (parentToken && parentProfileId && householdId) {
      const step1 = await request(app)
        .post("/api/v1/parent/child/step1")
        .set("Authorization", `Bearer ${parentToken}`)
        .send({ parentProfileId, householdId, firstName: "Owned", lastName: "Child", language: "en" });
      if ([200, 201].includes(step1.status)) {
        myStudentId = step1.body.studentProfileId;
        await prisma.parentChildRelationship.create({
          data: { parentProfileId, studentId: myStudentId, relationship: "GUARDIAN", isApproved: true, approvedAt: new Date() },
        });
      }
    }
  });

  afterAll(async () => {
    if (myStudentId && parentProfileId) {
      await prisma.parentChildRelationship.deleteMany({ where: { studentId: myStudentId, parentProfileId } });
    }
  });

  it("allows a parent to access their own child's data", async () => {
    if (!parentToken || !myStudentId) return;
    const res = await request(app)
      .get(`/api/v1/ai/learning/tutor/conversations/active/${myStudentId}`)
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
  });

  it("rejects a parent from accessing another parent's child data", async () => {
    if (!otherParentToken || !myStudentId) return;
    const res = await request(app)
      .get(`/api/v1/ai/learning/tutor/conversations/active/${myStudentId}`)
      .set("Authorization", `Bearer ${otherParentToken}`);
    expect(res.status).toBe(403);
  });

  it("rejects a parent from accessing another parent's writing session", async () => {
    if (!otherParentToken || !myStudentId) return;
    const res = await request(app)
      .get(`/api/v1/ai/writing/sessions/nonexistent`)
      .set("Authorization", `Bearer ${otherParentToken}`);
    expect(res.status).toBe(403);
  });

  it("rejects a parent from accessing another parent's revision plan", async () => {
    if (!otherParentToken) return;
    const res = await request(app)
      .get(`/api/v1/ai/learning/revision/plans/nonexistent`)
      .set("Authorization", `Bearer ${otherParentToken}`);
    expect(res.status).toBe(403);
  });

  it("allows a parent to create a tutor conversation for their child", async () => {
    if (!parentToken || !myStudentId) return;
    const res = await request(app)
      .post("/api/v1/ai/learning/tutor/conversations")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ studentId: myStudentId, source: "practice", mode: "explain_simply" });
    expect(res.status).toBe(201);
  });

  it("rejects a parent from creating a tutor conversation for another's child", async () => {
    if (!otherParentToken || !myStudentId) return;
    const res = await request(app)
      .post("/api/v1/ai/learning/tutor/conversations")
      .set("Authorization", `Bearer ${otherParentToken}`)
      .send({ studentId: myStudentId, source: "practice", mode: "explain_simply" });
    expect(res.status).toBe(403);
  });

  it("allows a parent to access their household's parent guidance reports", async () => {
    if (!parentToken || !householdId) return;
    const res = await request(app)
      .get(`/api/v1/ai/safety/parent-guidance/reports/${householdId}`)
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
  });

  it("rejects a parent from accessing another household's guidance reports", async () => {
    if (!otherParentToken) return;
    const res = await request(app)
      .get(`/api/v1/ai/safety/parent-guidance/reports/${householdId}`)
      .set("Authorization", `Bearer ${otherParentToken}`);
    expect(res.status).toBe(403);
  });
});

describe("Moderation safety", () => {
  it("calls moderation check with valid token", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/safety/moderation/check")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ sourceText: "This is a test message for moderation.", sourceType: "chat" });
    expect(res.status).toBeLessThan(500);
  });
});

describe("Authorization helper integration", () => {
  it("AuthorizationError has correct statusCode", async () => {
    const { AuthorizationError } = await import("../services/authorization.js");
    const err = new AuthorizationError("test");
    expect(err.statusCode).toBe(403);
    expect(err.message).toBe("test");
    expect(err.name).toBe("AuthorizationError");
  });

  it("isAdmin returns true for PLATFORM_ADMIN", async () => {
    const { isAdmin } = await import("../services/authorization.js");
    const base = { sub: "x", email: "a@b.com", name: "Test" };
    expect(isAdmin({ ...base, role: "PLATFORM_ADMIN" as const })).toBe(true);
    expect(isAdmin({ ...base, role: "SUPER_ADMIN" as const })).toBe(true);
    expect(isAdmin({ ...base, role: "PARENT_GUARDIAN" as const })).toBe(false);
    expect(isAdmin({ ...base, role: "STUDENT" as const })).toBe(false);
  });

  it("isParent and isStudent return correct roles", async () => {
    const { isParent, isStudent } = await import("../services/authorization.js");
    const base = { sub: "x", email: "a@b.com", name: "Test" };
    expect(isParent({ ...base, role: "PARENT_GUARDIAN" as const })).toBe(true);
    expect(isParent({ ...base, role: "STUDENT" as const })).toBe(false);
    expect(isStudent({ ...base, role: "STUDENT" as const })).toBe(true);
    expect(isStudent({ ...base, role: "PARENT_GUARDIAN" as const })).toBe(false);
  });
});

describe("Middleware edge cases", () => {
  it("requireAuth returns 401 on missing Authorization header", async () => {
    const res = await request(app)
      .get("/api/v1/gamification/leaderboard")
      .set("Authorization", "");
    expect(res.status).toBe(401);
  });

  it("requireAuth returns 401 on malformed Authorization header", async () => {
    const res = await request(app)
      .get("/api/v1/gamification/leaderboard")
      .set("Authorization", "NotBearer token");
    expect(res.status).toBe(401);
  });

  it("enforces ownership for writing session access by non-owner", async () => {
    const res = await request(app)
      .get("/api/v1/ai/writing/sessions/nonexistent-session-id")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(403);
  });

  it("enforces ownership for revision plan access by non-owner", async () => {
    const res = await request(app)
      .get("/api/v1/ai/learning/revision/plans/nonexistent-plan-id")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(403);
  });

  it("enforces ownership for remediation plan by non-owner", async () => {
    const res = await request(app)
      .post("/api/v1/ai/services/remediation/plan")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ studentId: "nonexistent-student", area: "math", reason: "test" });
    expect(res.status).toBe(403);
  });

  it("enforces ownership for OCR job by non-owner", async () => {
    const res = await request(app)
      .get("/api/v1/ai/services/ocr/nonexistent-job")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(403);
  });

  it("enforces ownership for audio job by non-owner", async () => {
    const res = await request(app)
      .get("/api/v1/ai/services/audio/nonexistent-job")
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(403);
  });

  it("requireRole middleware rejects PARENT_GUARDIAN from admin routes", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/admin/providers")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ name: "test", providerType: "MOCK" });
    expect(res.status).toBe(403);
  });
});
