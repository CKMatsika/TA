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
  it("returns 400 when required body fields are missing from tutor chat", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/learning/tutor/conversations/test-id/chat")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({});
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("message");
  });

  it("returns 400 when writing feedback has missing fields", async () => {
    if (!parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/writing/sessions/test-id/feedback")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({});
    expect(res.status).toBe(400);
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
