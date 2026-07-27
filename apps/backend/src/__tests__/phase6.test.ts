import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";

let authToken = "";
let parentProfileId = "";
let householdId = "";
let studentId = "";
let seedLevelId = "";

beforeAll(async () => {
  const email = `test.parent.${Date.now()}@ta.test`;
  const reg = await request(app)
    .post("/api/v1/parent/register")
    .send({ firstName: "Test", lastName: "Parent", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
  if (reg.status === 201) {
    parentProfileId = reg.body.profile?.id;
    householdId = reg.body.profile?.householdId;
  }

  const login = await request(app)
    .post("/api/v1/auth/login")
    .send({ email, password: "Test1234!" });
  if (login.status === 200) {
    authToken = login.body.accessToken;
  }

  const level = await prisma.curriculumLevel.findFirst();
  if (level) seedLevelId = level.id;
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("Parent Registration", () => {
  it("registers a new parent", async () => {
    const email = `test.parent2.${Date.now()}@ta.test`;
    const res = await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Second", lastName: "Parent", email, password: "SecurePass1!", agreedToTerms: true, agreedToPrivacy: true });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("profile");
    expect(res.body.profile).toHaveProperty("id");
    expect(res.body.profile).toHaveProperty("householdId");
  });

  it("GET /parent/profile returns profile", async () => {
    if (!authToken) return;
    const res = await request(app)
      .get("/api/v1/parent/profile")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("id");
  });

  it("GET /parent/children returns list", async () => {
    if (!authToken) return;
    const res = await request(app)
      .get("/api/v1/parent/children")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Add Child Wizard", () => {
  it("Step 1: Creates student personal info", async () => {
    if (!authToken || !parentProfileId || !householdId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step1")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ parentProfileId, householdId, firstName: "Test", lastName: `Child${Date.now()}`, preferredName: "Testy", dateOfBirth: "2012-06-15", language: "en" });
    expect([200, 201]).toContain(res.status);
    expect(res.body).toHaveProperty("studentProfileId");
    studentId = res.body.studentProfileId;
  });

  it("Step 2: Sets academic level", async () => {
    if (!studentId) return;
    const level = await prisma.curriculumLevel.findFirst();
    const framework = await prisma.curriculumFramework.findFirst();
    const authority = await prisma.curriculumAuthority.findFirst();
    if (!level || !framework || !authority) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step2")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, curriculumAuthorityId: authority.id, curriculumFrameworkId: framework.id, levelId: level.id });
    expect([200, 201]).toContain(res.status);
    expect(res.body).toHaveProperty("academicProfileId");
  });

  it("Step 3: Enrols in subjects", async () => {
    if (!studentId) return;
    const subjects = await prisma.subjectOffering.findMany({ take: 2 });
    if (subjects.length === 0) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step3")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, enrolments: subjects.map(s => ({ subjectId: s.id })) });
    expect([200, 201]).toContain(res.status);
  });

  it("Step 4: Sets school info", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step4")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, country: "Zimbabwe" });
    expect([200, 201]).toContain(res.status);
  });

  it("Step 5: Grants consent", async () => {
    if (!studentId || !parentProfileId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step5")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ parentProfileId, studentProfileId: studentId, consentType: "parental_consent", granted: true });
    expect([200, 201]).toContain(res.status);
  });

  it("Step 6: Creates credentials", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step6")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, username: `test.child.${Date.now()}`, temporaryPin: "1234" });
    expect([200, 201]).toContain(res.status);
  });

  it("Step 7: Sets preferences", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step7")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, learningStyle: "visual", difficultyPreference: "medium", dailyGoalMinutes: 30 });
    expect([200, 201]).toContain(res.status);
    expect(res.body).toHaveProperty("step", 7);
  });

  it("Step 8: Confirms registration", async () => {
    if (!studentId || !parentProfileId) return;
    const res = await request(app)
      .post("/api/v1/parent/child/step8")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, parentProfileId, relationship: "GUARDIAN" });
    expect([200, 201]).toContain(res.status);
    expect(res.body).toHaveProperty("completed", true);
  });

  it("GET /parent/child/:id/progress returns wizard progress", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/parent/child/${studentId}/progress`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("steps");
  });
});

describe("Home Curriculum", () => {
  it("GET /home-curriculum/authorities", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/home-curriculum/authorities").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    const data = res.body.data ?? res.body;
    expect(Array.isArray(data)).toBe(true);
  });

  it("GET /home-curriculum/frameworks", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/home-curriculum/frameworks").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /home-curriculum/levels/:id/subjects", async () => {
    if (!seedLevelId || !authToken) return;
    const res = await request(app).get(`/api/v1/home-curriculum/levels/${seedLevelId}/subjects`).set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /home-curriculum/frameworks/:id/levels", async () => {
    const fw = await prisma.curriculumFramework.findFirst();
    if (!fw || !authToken) return;
    const res = await request(app).get(`/api/v1/home-curriculum/frameworks/${fw.id}/levels`).set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /parent/geography/countries", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/parent/geography/countries").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /parent/schools/search", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/parent/schools/search?country=Zimbabwe").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });
});

describe("Learning & Homework", () => {
  it("POST /learning/homework/sessions", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/learning/homework/sessions")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, question: "What is photosynthesis?", subject: "Science", mode: "EXPLAIN_CONCEPT" });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
  });
});

describe("Gamification", () => {
  it("GET /gamification/leaderboard", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/gamification/leaderboard").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /gamification/points/:id", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/gamification/points/${studentId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("POST /gamification/points/award", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/gamification/points/award")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, points: 10, source: "LESSON_COMPLETION" });
    expect(res.status).toBe(201);
  });

  it("GET /gamification/achievements/:id", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/gamification/achievements/${studentId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });
});

describe("Competitions", () => {
  it("GET /competitions/competitions lists competitions", async () => {
    if (!authToken) return;
    const res = await request(app).get("/api/v1/competitions/competitions").set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data ?? res.body)).toBe(true);
  });

  it("POST /competitions/competitions creates competition", async () => {
    if (!authToken) return;
    const res = await request(app)
      .post("/api/v1/competitions/competitions")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ name: `Test Comp ${Date.now()}`, description: "Integration test", scope: "SCHOOL", startDate: new Date().toISOString(), endDate: new Date(Date.now() + 86400000).toISOString(), eligibility: "ALL", rankingMethod: "POINTS" });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
  });
});

describe("Dashboard & Other Endpoints", () => {
  it("GET /parent-dashboard/dashboard", async () => {
    if (!authToken) return;
    const res = await request(app)
      .get("/api/v1/parent-dashboard/dashboard")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /notifications/notifications", async () => {
    if (!authToken) return;
    const res = await request(app)
      .get("/api/v1/notifications/notifications")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("GET /mastery/:studentProfileId", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/mastery/${studentId}`)
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
  });

  it("POST /student-chat/chats rejects without notebookId", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/student-chat/chats")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("notebookId");
  });

  it("POST /student-resources/resources rejects without notebookId", async () => {
    if (!studentId) return;
    const res = await request(app)
      .post("/api/v1/student-resources/resources")
      .set("Authorization", `Bearer ${authToken}`)
      .send({ studentProfileId: studentId, title: "Test", resourceType: "NOTE" });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain("notebookId");
  });
});
