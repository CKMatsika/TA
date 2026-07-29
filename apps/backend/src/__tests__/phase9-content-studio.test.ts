import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";
import { seedQualityChecks } from "../services/content-studio.js";

let authToken = "";
let specialistToken = "";
let reviewerToken = "";
let publisherToken = "";
let lessonId = "";
let sectionId = "";
let reviewId = "";
let queueId = "";
let templateId = "";
let mediaId = "";

beforeAll(async () => {
  await seedQualityChecks();

  const ts = Date.now();
  const email = `p9.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Phase9", lastName: "Test", email, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const login = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234!" });
  if (login.status === 200) authToken = login.body.accessToken;

  let user = await prisma.teacher.findFirst({ where: { email } });
  if (user) {
    await prisma.teacher.update({ where: { id: user.id }, data: { role: "SUBJECT_SPECIALIST" } });
  }
  const login2 = await request(app).post("/api/v1/auth/login").send({ email, password: "Test1234!" });
  if (login2.status === 200) specialistToken = login2.body.accessToken;

  // Register a reviewer user
  const revEmail = `p9.reviewer.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Reviewer", lastName: "Test", email: revEmail, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const revUser = await prisma.teacher.findFirst({ where: { email: revEmail } });
  if (revUser) {
    await prisma.teacher.update({ where: { id: revUser.id }, data: { role: "REVIEWER" } });
  }
  const revLogin = await request(app).post("/api/v1/auth/login").send({ email: revEmail, password: "Test1234!" });
  if (revLogin.status === 200) reviewerToken = revLogin.body.accessToken;

  // Register a publisher user
  const pubEmail = `p9.publisher.${ts}@ta.test`;
  await request(app).post("/api/v1/parent/register").send({
    firstName: "Publisher", lastName: "Test", email: pubEmail, password: "Test1234!",
    agreedToTerms: true, agreedToPrivacy: true,
  });
  const pubUser = await prisma.teacher.findFirst({ where: { email: pubEmail } });
  if (pubUser) {
    await prisma.teacher.update({ where: { id: pubUser.id }, data: { role: "PUBLISHER" } });
  }
  const pubLogin = await request(app).post("/api/v1/auth/login").send({ email: pubEmail, password: "Test1234!" });
  if (pubLogin.status === 200) publisherToken = pubLogin.body.accessToken;
});

afterAll(async () => {
  await prisma.$disconnect();
});

function authHeaders(token: string) {
  return { Authorization: `Bearer ${token}` };
}

describe("Content Studio — Auth & Access", () => {
  it("rejects unauthenticated requests", async () => {
    const res = await request(app).get("/api/v1/content-studio/dashboard");
    expect(res.status).toBe(401);
  });

  it("allows specialist access", async () => {
    const res = await request(app).get("/api/v1/content-studio/dashboard").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Lessons CRUD", () => {
  it("creates a lesson", async () => {
    const auth = await prisma.teacher.findFirst({ where: { role: "SUBJECT_SPECIALIST" } });
    if (!auth) return;
    const authority = await prisma.curriculumAuthority.findFirst();
    const subject = await prisma.subjectOffering.findFirst();
    const res = await request(app).post("/api/v1/content-studio/lessons").set(authHeaders(specialistToken)).send({
      authorityId: authority?.id || "00000000-0000-0000-0000-000000000001",
      subjectId: subject?.id || "00000000-0000-0000-0000-000000000001",
      unitName: "Algebra", unitCode: "MATH-UNIT1",
      topicName: "Linear Equations", topicCode: "TOPIC1",
      lessonNumber: 1, title: "Introduction to Linear Equations",
      objectives: ["Solve simple linear equations"],
      createdById: auth.id,
    });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
    lessonId = res.body.id;
  });

  it("gets a lesson by id", async () => {
    if (!lessonId) return;
    const res = await request(app).get(`/api/v1/content-studio/lessons/${lessonId}`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
    expect(res.body.title).toBe("Introduction to Linear Equations");
  });

  it("updates a lesson", async () => {
    if (!lessonId) return;
    const res = await request(app).put(`/api/v1/content-studio/lessons/${lessonId}`).set(authHeaders(specialistToken)).send({
      title: "Updated Linear Equations",
    });
    expect(res.status).toBe(200);
  });

  it("lists content by status", async () => {
    const res = await request(app).get("/api/v1/content-studio/content/DRAFT").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
    expect(res.body.items).toBeDefined();
  });
});

describe("Content Studio — Sections", () => {
  it("creates a section", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/sections`).set(authHeaders(specialistToken)).send({
      sectionType: "INTRODUCTION", sortOrder: 0, title: "Welcome",
      contentJson: JSON.stringify({ text: "Hello" }),
    });
    expect(res.status).toBe(201);
    sectionId = res.body.id;
  });

  it("deletes a section", async () => {
    if (!sectionId) return;
    const res = await request(app).delete(`/api/v1/content-studio/sections/${sectionId}`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Review Workflow", () => {
  it("submits for review", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/submit`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });

  it("adds a review", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/reviews`).set(authHeaders(reviewerToken)).send({
      reviewType: "PEER_REVIEW", decision: "APPROVED", comment: "Looks good",
    });
    expect(res.status).toBe(201);
    reviewId = res.body.id;
  });

  it("lists review queue", async () => {
    const res = await request(app).get("/api/v1/content-studio/review-queue").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Version Control", () => {
  it("lists versions", async () => {
    if (!lessonId) return;
    const res = await request(app).get(`/api/v1/content-studio/lessons/${lessonId}/versions`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Publishing", () => {
  it("adds to publishing queue", async () => {
    if (!lessonId) return;
    const res = await request(app).post("/api/v1/content-studio/publishing-queue").set(authHeaders(specialistToken)).send({
      lessonId, scope: "IMMEDIATE",
    });
    expect(res.status).toBe(201);
    queueId = res.body.id;
  });

  it("lists publishing queue", async () => {
    const res = await request(app).get("/api/v1/content-studio/publishing-queue").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });

  it("publishes a lesson", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/publish`).set(authHeaders(publisherToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Templates", () => {
  it("creates a template", async () => {
    const res = await request(app).post("/api/v1/content-studio/templates").set(authHeaders(specialistToken)).send({
      name: "Standard Lesson", category: "lesson", sections: [{ type: "INTRODUCTION" }, { type: "OBJECTIVES" }],
    });
    expect(res.status).toBe(201);
    templateId = res.body.id;
  });

  it("lists templates", async () => {
    const res = await request(app).get("/api/v1/content-studio/templates").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Quality & Standards", () => {
  it("lists quality checks", async () => {
    const res = await request(app).get("/api/v1/content-studio/quality-checks").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it("lists content standards", async () => {
    const res = await request(app).get("/api/v1/content-studio/content-standards").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });

  it("validates lesson standards", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/validate-standards`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("valid");
  });
});

describe("Content Studio — Search", () => {
  it("searches content", async () => {
    const res = await request(app).get("/api/v1/content-studio/search?q=linear").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });

  it("requires query parameter", async () => {
    const res = await request(app).get("/api/v1/content-studio/search").set(authHeaders(specialistToken));
    expect(res.status).toBe(400);
  });
});

describe("Content Studio — Pilot Programs", () => {
  it("creates a pilot program", async () => {
    const res = await request(app).post("/api/v1/content-studio/pilot-programs").set(authHeaders(specialistToken)).send({
      name: "Test Pilot", scope: "schools", targets: ["school-1", "school-2"],
    });
    expect(res.status).toBe(201);
  });

  it("lists pilot programs", async () => {
    const res = await request(app).get("/api/v1/content-studio/pilot-programs").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Localization", () => {
  it("creates a translation", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/translations`).set(authHeaders(specialistToken)).send({
      locale: "SN", title: "Chidzidzo cheAlgebra", contentJson: "{}",
    });
    expect([201, 200]).toContain(res.status);
  });

  it("lists translations", async () => {
    if (!lessonId) return;
    const res = await request(app).get(`/api/v1/content-studio/lessons/${lessonId}/translations`).set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Audit", () => {
  it("returns audit trail", async () => {
    const res = await request(app).get("/api/v1/content-studio/audit").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — Activity & Dashboard", () => {
  it("returns recent activity", async () => {
    const res = await request(app).get("/api/v1/content-studio/activity").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });
});

describe("Content Studio — AI Generation", () => {
  it("rejects invalid generation type", async () => {
    const res = await request(app).post("/api/v1/content-studio/generate/invalid-type").set(authHeaders(specialistToken)).send({ title: "Test" });
    expect(res.status).toBe(400);
  });
});

describe("Content Studio — Sources & Media", () => {
  it("creates a source", async () => {
    const res = await request(app).post("/api/v1/content-studio/sources").set(authHeaders(specialistToken)).send({
      title: "Test Source", fileName: "test.pdf", filePath: "/tmp/test.pdf", mimeType: "application/pdf", sourceType: "pdf",
    });
    expect(res.status).toBe(201);
  });

  it("creates a media asset", async () => {
    const res = await request(app).post("/api/v1/content-studio/media").set(authHeaders(specialistToken)).send({
      title: "Test Image", mediaType: "IMAGE", fileName: "test.png", filePath: "/tmp/test.png", mimeType: "image/png",
    });
    expect(res.status).toBe(201);
    mediaId = res.body.id;
  });

  it("lists media", async () => {
    const res = await request(app).get("/api/v1/content-studio/media").set(authHeaders(specialistToken));
    expect(res.status).toBe(200);
  });

  it("improvement suggestions", async () => {
    if (!lessonId) return;
    const res = await request(app).post(`/api/v1/content-studio/lessons/${lessonId}/improvements`).set(authHeaders(specialistToken)).send({
      category: "examples", suggestion: "Add more real-world examples", severity: "suggestion",
    });
    expect(res.status).toBe(201);
    const res2 = await request(app).get(`/api/v1/content-studio/lessons/${lessonId}/improvements`).set(authHeaders(specialistToken));
    expect(res2.status).toBe(200);
    expect(res2.body.length).toBeGreaterThan(0);
  });
});
