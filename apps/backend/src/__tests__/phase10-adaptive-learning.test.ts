import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";

let authToken = "";
let userId = "";
let challengeId = "";
let questId = "";
let groupId = "";
let discussionId = "";
let goalId = "";
let scheduleId = "";

beforeAll(async () => {
  const ts = Date.now();
  const email = `p10.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Phase10", lastName: "Test", email, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234!" });
  if (login.status === 200) authToken = login.body.accessToken;

  const user = await prisma.teacher.findFirst({ where: { email } });
  if (user) userId = user.id;

  // Seed XP levels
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

function auth() {
  return { Authorization: `Bearer ${authToken}` };
}

// ── Auth ───────────────────────────────────────────────────────────────

describe("Phase 10 — Auth & Access", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/goals");
    expect(res.status).toBe(401);
  });

  it("allows authenticated access", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/goals").set(auth());
    expect(res.status).toBe(200);
  });
});

// ── Learning Goals ────────────────────────────────────────────────────

describe("Phase 10 — Learning Goals", () => {
  it("creates a learning goal", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/goals").set(auth()).send({
      goalType: "daily_lesson", target: 5,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    goalId = res.body.id;
  });

  it("lists goals", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/goals").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("gets a single goal", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/goals/${goalId}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.goalType).toBe("daily_lesson");
  });

  it("tracks goal progress", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/goals/${goalId}/progress`).set(auth()).send({ current: 5 });
    expect(res.status).toBe(200);
    expect(res.body.achieved).toBe(true);
  });

  it("deletes a goal", async () => {
    const res = await request(app).delete(`/api/v1/adaptive-learning/goals/${goalId}`).set(auth());
    expect(res.status).toBe(200);
  });
});

// ── Study Schedules ───────────────────────────────────────────────────

describe("Phase 10 — Study Schedules", () => {
  it("creates a schedule", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/schedules").set(auth()).send({
      dayOfWeek: 1, startTime: "14:00", durationMinutes: 60,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    scheduleId = res.body.id;
  });

  it("lists schedules", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/schedules").set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("deletes a schedule", async () => {
    const res = await request(app).delete(`/api/v1/adaptive-learning/schedules/${scheduleId}`).set(auth());
    expect(res.status).toBe(200);
  });
});

// ── XP Levels ─────────────────────────────────────────────────────────

describe("Phase 10 — XP Levels", () => {
  it("lists XP levels", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/xp-levels").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(4);
  });

  it("finds level for XP value", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/xp-levels/for-xp?xp=150").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.level).toBe(2);
  });
});

// ── Challenges ────────────────────────────────────────────────────────

describe("Phase 10 — Challenges", () => {
  it("creates a challenge", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/challenges").set(auth()).send({
      name: "Weekend Warrior",
      challengeType: "weekly",
      criteriaType: "lessons_completed",
      criteriaValue: 5,
      xpReward: 200,
      startDate: new Date().toISOString(),
      endDate: new Date(Date.now() + 86400000 * 7).toISOString(),
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    challengeId = res.body.id;
  });

  it("lists challenges", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/challenges").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("joins a challenge", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/challenges/${challengeId}/join`).set(auth());
    expect(res.status).toBe(200);
  });

  it("updates challenge progress", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/challenges/${challengeId}/progress`).set(auth()).send({ progress: 5 });
    expect(res.status).toBe(200);
  });

  it("shows challenge leaderboard", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/challenges/${challengeId}/leaderboard`).set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

// ── Quests ────────────────────────────────────────────────────────────

describe("Phase 10 — Quests", () => {
  it("creates a quest", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/quests").set(auth()).send({
      title: "Master Algebra",
      questType: "subject_mastery",
      xpReward: 500,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    questId = res.body.id;
  });

  it("lists quests", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/quests").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("starts a quest", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/quests/${questId}/start`).set(auth());
    expect(res.status).toBe(200);
  });

  it("updates quest progress", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/quests/${questId}/progress`).set(auth()).send({ progress: 0.5 });
    expect(res.status).toBe(200);
    expect(res.body.progress).toBe(0.5);
  });
});

// ── Certificates ──────────────────────────────────────────────────────

describe("Phase 10 — Certificates", () => {
  let certId = "";
  let certHash = "";

  it("issues a certificate", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/certificates").set(auth()).send({
      studentId: userId,
      certificateType: "course_completion",
      title: "Math Mastery",
      recipientName: "Phase10 Test",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    expect(res.body).toHaveProperty("uniqueHash");
    certId = res.body.id;
    certHash = res.body.uniqueHash;
  });

  it("lists certificates", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/certificates").set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("verifies certificate by hash", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/certificates/verify/${certHash}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Math Mastery");
  });
});

// ── Study Groups ──────────────────────────────────────────────────────

describe("Phase 10 — Study Groups", () => {
  it("creates a study group", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/groups").set(auth()).send({
      name: "Math Study Circle",
      description: "Let's conquer math together",
      isPublic: true,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    groupId = res.body.id;
  });

  it("lists study groups", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/groups").set(auth());
    expect(res.status).toBe(200);
    expect(res.body.items.length).toBeGreaterThanOrEqual(1);
  });

  it("returns group members", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/groups/${groupId}/members`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("already a member as creator", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/groups/${groupId}/members`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.some((m: any) => m.studentId === userId)).toBe(true);
  });
});

// ── Group Discussions ─────────────────────────────────────────────────

describe("Phase 10 — Group Discussions", () => {
  it("creates a discussion", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/groups/${groupId}/discussions`).set(auth()).send({
      title: "Study Plan",
      content: "Let's plan our study schedule",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    discussionId = res.body.id;
  });

  it("lists discussions", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/groups/${groupId}/discussions`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("posts a message", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/discussions/${discussionId}/messages`).set(auth()).send({
      content: "I agree!",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
  });

  it("lists messages", async () => {
    const res = await request(app).get(`/api/v1/adaptive-learning/discussions/${discussionId}/messages`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });
});

// ── Peer Mentoring ────────────────────────────────────────────────────

describe("Phase 10 — Peer Mentoring", () => {
  let sessionId = "";

  it("schedules a mentor session", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/mentor-sessions").set(auth()).send({
      mentorId: userId,
      menteeId: userId,
      subjectId: "math",
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    sessionId = res.body.id;
  });

  it("lists mentor sessions", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/mentor-sessions").set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("asMentor");
    expect(res.body).toHaveProperty("asMentee");
  });

  it("completes a mentor session", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/mentor-sessions/${sessionId}/complete`).set(auth()).send({
      mentorNotes: "Great session",
    });
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("completed");
  });

  it("rates a mentor session", async () => {
    const res = await request(app).post(`/api/v1/adaptive-learning/mentor-sessions/${sessionId}/rate`).set(auth()).send({
      rating: 5,
    });
    expect(res.status).toBe(200);
    expect(res.body.menteeRating).toBe(5);
  });
});

// ── Engagement Score ──────────────────────────────────────────────────

describe("Phase 10 — Engagement Score", () => {
  it("calculates engagement score", async () => {
    const res = await request(app).post("/api/v1/adaptive-learning/engagement/calculate").set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("engagementScore");
  });

  it("retrieves engagement score", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/engagement").set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("engagementScore");
  });
});

// ── Adaptive Recommendations ──────────────────────────────────────────

describe("Phase 10 — Adaptive Recommendations", () => {
  it("returns recommendations", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/recommendations").set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("recommendedDifficulty");
    expect(res.body).toHaveProperty("recommendedExplanationStyle");
  });
});

// ── Dashboard ─────────────────────────────────────────────────────────

describe("Phase 10 — Dashboard", () => {
  it("returns student dashboard", async () => {
    const res = await request(app).get("/api/v1/adaptive-learning/dashboard").set(auth());
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("goals");
    expect(res.body).toHaveProperty("engagement");
    expect(res.body).toHaveProperty("groupCount");
    expect(res.body).toHaveProperty("certificateCount");
  });
});
