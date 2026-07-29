import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";

let userToken = "";
let user2Token = "";
let userId = "";
let userId2 = "";
let certId = "";
let srItemId = "";
let mockExamId = "";
let coachSessionId = "";

beforeAll(async () => {
  const ts = Date.now();

  // User 1
  const email = `gap.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Gap1", lastName: "Test", email, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234!" });
  if (login.status === 200) userToken = login.body.accessToken;
  const user = await prisma.teacher.findFirst({ where: { email } });
  if (user) userId = user.id;

  // User 2 (for cross-user/isolation tests)
  const email2 = `gap2.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Gap2", lastName: "Test", email: email2, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login2 = await request(app).post("/api/v1/auth/login").send({ email: email2, password: "Test1234!" });
  if (login2.status === 200) user2Token = login2.body.accessToken;
  const user2 = await prisma.teacher.findFirst({ where: { email: email2 } });
  if (user2) userId2 = user2.id;

  // Seed XP levels if needed
  const existing = await prisma.xPLevel.findFirst();
  if (!existing) {
    await prisma.xPLevel.createMany({
      data: [
        { level: 1, minXP: 0, maxXP: 99, title: "Beginner" },
        { level: 2, minXP: 100, maxXP: 499, title: "Scholar" },
        { level: 3, minXP: 500, maxXP: 1999, title: "Master" },
        { level: 4, minXP: 2000, maxXP: 9999, title: "Genius" },
      ],
    });
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

function auth(token: string) {
  return { Authorization: `Bearer ${token}` };
}

// ── QR Code ───────────────────────────────────────────────────────────

describe("QR Code Generation", () => {
  it("generates QR code for certificate", async () => {
    const c = await request(app).post("/api/v1/adaptive-learning/certificates").set(auth(userToken)).send({
      studentId: userId, certificateType: "course_completion", title: "QR Test", recipientName: "Gap1 Test",
    });
    expect(c.status).toBe(201);
    certId = c.body.id;

    const res = await request(app).get(`/api/v1/adaptive-learning/certificates/${certId}/qr`).set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("qrDataURL");
    expect(res.body).toHaveProperty("uniqueHash");
    expect(res.body.qrDataURL).toContain("data:image/png;base64");
  });
});

// ── Spaced Repetition (SM-2) ──────────────────────────────────────────

describe("Spaced Repetition SM-2", () => {
  it("creates an item", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/spaced-repetition/items").set(auth(userToken)).send({
      cardType: "flashcard", frontText: "What is 2+2?", backText: "4",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    srItemId = res.body.id;
  });

  it("lists due items", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/spaced-repetition/due").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("reviews item with SM-2 quality", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/spaced-repetition/items/${srItemId}/review`).set(auth(userToken)).send({ quality: 4 });
    expect(res.status).toBe(200);
    expect(res.body.repetitions).toBe(1);
    expect(res.body.interval).toBe(1);
  });

  it("returns spaced repetition stats", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/spaced-repetition/stats").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("total");
    expect(res.body).toHaveProperty("due");
  });
});

// ── Mock Examinations ─────────────────────────────────────────────────

describe("Mock Examinations", () => {
  it("creates a mock exam", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/mock-exams").set(auth(userToken)).send({
      title: "Math Mock Exam", subjectId: "math", durationMinutes: 60, totalMarks: 50, questionCount: 10,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    mockExamId = res.body.id;
  });

  it("lists mock exams", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/mock-exams").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("starts a mock exam", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/mock-exams/${mockExamId}/start`).set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("in_progress");
  });

  it("submits a mock exam", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/mock-exams/${mockExamId}/submit`).set(auth(userToken)).send({
      answers: { q1: "A", q2: "B" }, score: 35, totalMarks: 50,
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("completed");
    expect(res.body.percentage).toBe(70);
  });

  it("shows exam countdown", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/mock-exams/countdown").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ── Knowledge Map ─────────────────────────────────────────────────────

describe("Knowledge Map", () => {
  it("retrieves knowledge map", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/knowledge-map").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("nodes");
    expect(res.body).toHaveProperty("edges");
  });

  it("updates knowledge map", async () => {
    await request(app).post("/api/v1/adaptive-learning/engagement/calculate").set(auth(userToken));
    const res = await request(app).put("/api/v1/adaptive-learning/knowledge-map").set(auth(userToken)).send({
      nodes: [{ id: "algebra", label: "Algebra", status: "weak" }],
      edges: [{ source: "arithmetic", target: "algebra", type: "prerequisite" }],
    });
    expect(res.status).toBe(200);
    const weak = JSON.parse(res.body.weakTopics);
    expect(weak).toContain("Algebra");
  });
});

// ── Notifications ─────────────────────────────────────────────────────

describe("Notifications", () => {
  it("returns notifications", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/notifications").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("returns unread count", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/notifications/unread-count").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("count");
  });
});

// ── AI Learning Coach ─────────────────────────────────────────────────

describe("AI Learning Coach", () => {
  it("creates a coach session", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/coach/sessions").set(auth(userToken)).send({
      sessionType: "check_in",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    coachSessionId = res.body.id;
  });

  it("lists coach sessions", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/coach/sessions").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("gets a coach session with messages", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/coach/sessions/${coachSessionId}`).set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("messages");
    expect(res.body.messages.length).toBeGreaterThanOrEqual(1);
  });

  it("sends a message to coach and gets auto-reply", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/coach/sessions/${coachSessionId}/messages`).set(auth(userToken)).send({
      content: "I'm struggling with math problems",
    });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("coach");
    expect(res.body.coach.content).toContain("challenging");
  });

  it("coach replies contextually for different topics", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/coach/sessions/${coachSessionId}/messages`).set(auth(userToken)).send({
      content: "I need to set some study goals",
    });
    expect(res.status).toBe(200);
    expect(res.body.coach.content).toContain("goal");
  });
});

// ── Adaptive Recommendations (Enhanced) ───────────────────────────────

describe("Enhanced Adaptive Recommendations", () => {
  it("returns enhanced recommendations with history", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/recommendations/enhanced").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("recommendedDifficulty");
    expect(res.body).toHaveProperty("recommendedPace");
    expect(res.body).toHaveProperty("recommendationReasoning");
    expect(res.body).toHaveProperty("streakDays");
    expect(res.body).toHaveProperty("goalCompletionRate");
    expect(res.body).toHaveProperty("averageExamScore");
    expect(res.body).toHaveProperty("spacedRepetitionDue");
  });
});

// ── Challenge Scopes ──────────────────────────────────────────────────

describe("Challenge Scopes", () => {
  it("creates challenge with scope", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/challenges").set(auth(userToken)).send({
      name: "Province Challenge",
      challengeType: "weekly",
      criteriaType: "lessons_completed",
      criteriaValue: 5,
      scope: "province",
      provinceId: "prov-1",
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000 * 7).toISOString(),
    });
    expect(res.status).toBe(201);
    expect(res.body.scope).toBe("province");
  });

  it("filters challenges by scope", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/challenges/scope/province").set(auth(userToken));
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });
});

// ── Cross-User Security / Isolation ───────────────────────────────────

describe("Cross-User Security & Data Isolation", () => {
  it("user1 cannot see user2 goals", async () => {
    await request(app).post("/api/v1/adaptive-learning/goals").set(auth(userId2)).send({
      goalType: "private_goal", target: 10,
    });
    const res = await request(app).get("/api/v1/adaptive-learning/goals").set(auth(userToken));
    expect(res.status).toBe(200);
    for (const goal of res.body.items) {
      expect(goal.goalType).not.toBe("private_goal");
    }
  });

  it("user1 cannot access user2 certificates list", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/certificates").set(auth(userToken));
    expect(res.status).toBe(200);
    for (const c of res.body) {
      expect(c.studentId).toBe(userId);
    }
  });

  it("user1 cannot modify user2 spaced repetition items", async () => {
    const itemRes = await request(app).post("/api/v1/adaptive-learning/spaced-repetition/items").set(auth(userId2)).send({
      cardType: "flashcard", frontText: "User2 secret", backText: "hidden",
    });
    const itemId = itemRes.body.id;

    const res = await request(app).post(`/api/v1/adaptive-learning/spaced-repetition/items/${itemId}/review`).set(auth(userToken)).send({ quality: 5 });
    expect(res.status).toBe(400);
  });

  it("user1 goals isolated from user2", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/goals").set(auth(userToken));
    expect(res.status).toBe(200);
    if (res.body.items.length > 0) {
      for (const g of res.body.items) expect(g.studentId).toBe(userId);
    }
  });

  it("user1 cannot access user2 coach sessions", async () => {
    await request(app).post("/api/v1/adaptive-learning/coach/sessions").set(auth(userId2)).send({ sessionType: "check_in" });

    const res = await request(app).get("/api/v1/adaptive-learning/coach/sessions").set(auth(userToken));
    expect(res.status).toBe(200);
    for (const s of res.body) {
      expect(s.studentId).toBe(userId);
    }
  });
});
