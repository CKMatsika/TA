import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";
import jwt from "jsonwebtoken";

let authToken = "";
let user2Token = "";
let adminToken = "";
let userId = "";
let userId2 = "";
let recommendationId = "";
let interventionId = "";
let taskId = "";
let riskId = "";
let reportId = "";

const JWT_SECRET = process.env.JWT_SECRET ?? "teacher-assistant-secret-change-in-production";

beforeAll(async () => {
  const ts = Date.now();

  // Create user 1
  const email = `li.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "LI1", lastName: "Test", email, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234!" });
  if (login.status === 200) authToken = login.body.accessToken;
  const user = await prisma.teacher.findFirst({ where: { email } });
  if (user) userId = user.id;

  // Create user 2
  const email2 = `li2.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "LI2", lastName: "Test", email: email2, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login2 = await request(app).post("/api/v1/auth/login").send({ email: email2, password: "Test1234!" });
  if (login2.status === 200) user2Token = login2.body.accessToken;
  const user2 = await prisma.teacher.findFirst({ where: { email: email2 } });
  if (user2) userId2 = user2.id;

  // Create admin user directly
  const adminEmail = `admin.${ts}@ta.test`;
  const adminUser = await prisma.teacher.create({
    data: {
      name: "Admin User",
      email: adminEmail,
      passwordHash: "admin",
      role: "PLATFORM_ADMIN",
    },
  });
  adminToken = jwt.sign(
    { sub: adminUser.id, email: adminEmail, role: "PLATFORM_ADMIN", name: "Admin User" },
    JWT_SECRET,
    { expiresIn: "1h" },
  );

  // Seed: create a learning event for user 1 (needed by several services)
  await prisma.learningEvent.create({
    data: {
      studentId: userId,
      eventType: "LESSON_STARTED",
      activityType: "lesson",
      idempotencyKey: `seed-${ts}`,
      timestamp: new Date(),
    },
  }).catch(() => {});
});

afterAll(async () => {
  await prisma.$disconnect();
});

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

function ok(status: number, ...extra: number[]) {
  expect([200, 201, ...extra]).toContain(status);
}

describe("Auth & Access", () => {
  it("returns 401 for unauthenticated GET /events", async () => {
    const res = await request(app).get("/api/v1/learning-intelligence/events");
    expect(res.status).toBe(401);
  });

  it("returns 401 for unauthenticated POST /events", async () => {
    const res = await request(app).post("/api/v1/learning-intelligence/events");
    expect(res.status).toBe(401);
  });
});

describe("Learning Events", () => {
  it("creates a learning event", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/events").set(auth(authToken)).send({
      eventType: "LESSON_STARTED",
      activityType: "lesson",
      idempotencyKey: `test-${Date.now()}`,
      subjectId: "math",
      metadata: { lessonTitle: "Algebra Basics" },
    });
    ok(res.status);
  });

  it("lists learning events", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/events").set(auth(authToken));
    ok(res.status);
    expect(res.body).toHaveProperty("items");
    expect(res.body).toHaveProperty("total");
  });

  it("gets event stats", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/events/stats").set(auth(authToken));
    ok(res.status);
  });
});

describe("Mastery Evidence", () => {
  it("records mastery evidence", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/mastery/evidence").set(auth(authToken)).send({
      subjectId: "math",
      objectiveId: "obj-1",
      evidenceType: "quiz",
      score: 0.85,
    });
    ok(res.status);
  });

  it("gets mastery summary", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/mastery").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("calculates mastery for an objective", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/mastery/calculate/obj-1").set(auth(authToken));
    ok(res.status);
  });
});

describe("Mastery Decay", () => {
  it("gets decay due items", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/mastery/decay-due").set(auth(authToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("rejects decay check for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/mastery/check-decay").set(auth(authToken));
    expect(res.status).toBe(403);
  });

  it("allows decay check for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/mastery/check-decay").set(auth(adminToken));
    ok(res.status);
  });
});

describe("Explainable Recommendations", () => {
  it("generates recommendations", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/recommendations/generate").set(auth(authToken));
    ok(res.status, 400);
  });

  it("lists recommendations", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/recommendations").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
    if (res.body.length > 0) recommendationId = res.body[0].id;
  });

  it("updates recommendation status to ACCEPTED", async () => {
    if (!authToken || !recommendationId) return;
    const res = await request(app).patch(`/api/v1/learning-intelligence/recommendations/${recommendationId}/status`).set(auth(authToken)).send({ status: "ACCEPTED" });
    ok(res.status);
  });

  it("updates recommendation status to COMPLETED with rating", async () => {
    if (!authToken || !recommendationId) return;
    const res = await request(app).patch(`/api/v1/learning-intelligence/recommendations/${recommendationId}/status`).set(auth(authToken)).send({ status: "COMPLETED", helpfulRating: 4 });
    ok(res.status);
  });
});

describe("Weak Topic Detection", () => {
  it("lists weak topics", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/weak-topics").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Educational Risk Signals", () => {
  it("calculates risk signals", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/risks/calculate").set(auth(authToken));
    ok(res.status, 400);
  });

  it("lists risk signals", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/risks").set(auth(authToken));
    ok(res.status);
    if (res.status === 200 && res.body.length > 0) riskId = res.body[0].id;
  });

  it("resolves a risk signal", async () => {
    if (!authToken || !riskId) return;
    const res = await request(app).post(`/api/v1/learning-intelligence/risks/${riskId}/resolve`).set(auth(authToken)).send({ reason: "Addressed in tutoring session" });
    ok(res.status);
  });
});

describe("Intervention Plans", () => {
  it("creates an intervention plan", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/interventions").set(auth(authToken)).send({
      planType: "tutoring",
      objective: "Improve algebra understanding",
      tasks: [{ taskType: "lesson", order: 1, subjectId: "math" }],
    });
    ok(res.status);
    expect(res.body).toHaveProperty("id");
    interventionId = res.body.id;
    if (res.body.tasks && res.body.tasks.length > 0) taskId = res.body.tasks[0].id;
  });

  it("lists intervention plans", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/interventions").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("updates intervention plan status", async () => {
    if (!authToken || !interventionId) return;
    const res = await request(app).patch(`/api/v1/learning-intelligence/interventions/${interventionId}/status`).set(auth(authToken)).send({
      status: "ACTIVE", parentApprovalStatus: "APPROVED",
    });
    ok(res.status);
  });

  it("updates a task status within an intervention", async () => {
    if (!authToken || !taskId) return;
    const res = await request(app).patch(`/api/v1/learning-intelligence/interventions/tasks/${taskId}/status`).set(auth(authToken)).send({ status: "COMPLETED" });
    ok(res.status);
  });

  it("reviews an intervention plan", async () => {
    if (!authToken || !interventionId) return;
    const res = await request(app).post(`/api/v1/learning-intelligence/interventions/${interventionId}/review`).set(auth(authToken)).send({
      reviewType: "regular",
      progress: 50,
      notes: "Making progress",
    });
    ok(res.status);
  });

  it("adjusts plan time", async () => {
    if (!authToken || !interventionId) return;
    const res = await request(app).patch(`/api/v1/learning-intelligence/interventions/${interventionId}/adjust-time`).set(auth(authToken)).send({
      dailyMinutes: 30,
    });
    ok(res.status);
  });
});

describe("Student Insights", () => {
  it("generates a student insight snapshot", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/insights/generate").set(auth(authToken));
    ok(res.status, 400);
  });

  it("gets latest insight", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/insights").set(auth(authToken));
    ok(res.status);
  });

  it("gets insight history", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/insights/history").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("supports studentId query param for insights", async () => {
    if (!authToken || !userId) return;
    const res = await request(app).get(`/api/v1/learning-intelligence/insights?studentId=${userId}`).set(auth(authToken));
    ok(res.status);
  });
});

describe("Parent Reports", () => {
  it("generates a parent report", async () => {
    if (!authToken) return;
    const res = await request(app).post(`/api/v1/learning-intelligence/parent-reports/${userId}/generate`).set(auth(authToken)).send({
      reportType: "WEEKLY_SUMMARY", periodStart: "2024-01-01", periodEnd: "2024-01-07",
    });
    ok(res.status, 400);
    if (res.status === 200 || res.status === 201) reportId = res.body.id;
  });

  it("lists parent reports", async () => {
    if (!authToken) return;
    const res = await request(app).get(`/api/v1/learning-intelligence/parent-reports/${userId}`).set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("regenerates a parent report", async () => {
    if (!authToken || !reportId) return;
    const res = await request(app).post(`/api/v1/learning-intelligence/parent-reports/${reportId}/regenerate`).set(auth(authToken));
    ok(res.status, 400);
  });
});

describe("Specialist Insights", () => {
  it("gets specialist insights", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/specialist-insights").set(auth(authToken));
    ok(res.status);
  });

  it("gets subject-specific insights", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/specialist-insights/subject/math").set(auth(authToken));
    ok(res.status);
  });

  it("gets objective-specific insights", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/specialist-insights/objective/obj-1").set(auth(authToken));
    ok(res.status);
  });
});

describe("Admin Outcomes", () => {
  it("rejects admin metrics for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/admin/metrics").set(auth(authToken));
    expect(res.status).toBe(403);
  });

  it("allows admin metrics for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/admin/metrics").set(auth(adminToken));
    ok(res.status);
  });

  it("rejects admin cohorts for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/admin/cohorts").set(auth(authToken));
    expect(res.status).toBe(403);
  });

  it("allows admin cohorts for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/admin/cohorts").set(auth(adminToken));
    ok(res.status);
  });

  it("rejects admin aggregate for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/admin/aggregate").set(auth(authToken)).send({
      dimension: "subject", periodStart: "2024-01-01", periodEnd: "2024-01-07",
    });
    expect(res.status).toBe(403);
  });

  it("allows admin aggregate for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/admin/aggregate").set(auth(adminToken)).send({
      dimension: "subject", periodStart: "2024-01-01", periodEnd: "2024-01-07",
    });
    ok(res.status, 400);
  });

  it("rejects failed jobs for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/jobs/failed").set(auth(authToken));
    expect(res.status).toBe(403);
  });

  it("rejects pending jobs for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/jobs/pending").set(auth(authToken));
    expect(res.status).toBe(403);
  });
});

describe("Notification Preferences", () => {
  it("lists notification preferences", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/notification-preferences").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("updates a notification preference", async () => {
    if (!authToken) return;
    const res = await request(app).put("/api/v1/learning-intelligence/notification-preferences/student_revision/in_app").set(auth(authToken)).send({ isEnabled: false });
    ok(res.status);
  });

  it("lists notifications", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/notifications").set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Background Jobs", () => {
  it("rejects job retry for non-admin", async () => {
    if (!authToken) return;
    const res = await request(app).post("/api/v1/learning-intelligence/jobs/nonexistent/retry").set(auth(authToken));
    expect(res.status).toBe(403);
  });

  it("allows pending jobs for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/jobs/pending").set(auth(adminToken));
    ok(res.status);
  });

  it("allows failed jobs for admin", async () => {
    if (!adminToken) return;
    const res = await request(app).get("/api/v1/learning-intelligence/jobs/failed").set(auth(adminToken));
    ok(res.status);
  });
});

describe("Cross-User Security & Data Isolation", () => {
  it("user1 cannot see user2's interventions", async () => {
    if (!authToken || !user2Token) return;
    const intRes = await request(app).post("/api/v1/learning-intelligence/interventions").set(auth(user2Token)).send({
      planType: "tutoring",
      objective: "User2 secret",
      tasks: [{ taskType: "lesson", order: 1 }],
    });
    if (![200, 201].includes(intRes.status)) return;
    const intId = intRes.body.id;
    const res = await request(app).get("/api/v1/learning-intelligence/interventions").set(auth(authToken));
    expect(res.status).toBe(200);
    const ids = (res.body as any[]).map((i: any) => i.id || i.interventionId);
    expect(ids).not.toContain(intId);
  });

  it("user1 cannot modify user2's recommendations", async () => {
    if (!authToken || !user2Token) return;
    const genRes = await request(app).post("/api/v1/learning-intelligence/recommendations/generate").set(auth(user2Token));
    if (genRes.status !== 200) return;
    const recList = await request(app).get("/api/v1/learning-intelligence/recommendations").set(auth(user2Token));
    if (!recList.body.length) return;
    const recId = recList.body[0].id;
    const res = await request(app).patch(`/api/v1/learning-intelligence/recommendations/${recId}/status`).set(auth(authToken)).send({ status: "ACCEPTED" });
    expect(res.status).toBe(403);
  });

  it("user1 cannot access user2's parent reports", async () => {
    if (!authToken || !userId2) return;
    const res = await request(app).get(`/api/v1/learning-intelligence/parent-reports/${userId2}`).set(auth(authToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(0);
  });

  it("user1 cannot see user2's risk signals", async () => {
    if (!authToken || !user2Token) return;
    await request(app).post("/api/v1/learning-intelligence/risks/calculate").set(auth(user2Token));
    const res = await request(app).get("/api/v1/learning-intelligence/risks").set(auth(authToken));
    ok(res.status);
    if (res.status === 200) {
      for (const signal of res.body) {
        expect(signal.studentId || signal.userId).toBe(userId);
      }
    }
  });
});

describe("Student ID Query Param Support", () => {
  it("recommendations supports studentId query param", async () => {
    if (!authToken || !userId) return;
    const res = await request(app).get(`/api/v1/learning-intelligence/recommendations?studentId=${userId}`).set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("weak-topics supports studentId query param", async () => {
    if (!authToken || !userId) return;
    const res = await request(app).get(`/api/v1/learning-intelligence/weak-topics?studentId=${userId}`).set(auth(authToken));
    ok(res.status);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
