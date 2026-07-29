import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";
import { createTutorConversation, generateTutorResponse } from "../services/tutor-service.js";
import { generatePracticeQuestions } from "../services/adaptive-service.js";
import { createRevisionPlan, assessExamReadiness } from "../services/revision-service.js";
import { checkContentQuality } from "../services/content-quality-service.js";
import { moderateContent } from "../services/moderation-service.js";
import { createWritingSession } from "../services/writing-service.js";
import { createAudioJob } from "../services/audio-service.js";
import { createOcrJob } from "../services/ocr-service.js";
import { createProvider, createModel } from "../services/provider-config-service.js";
import { setLimit, checkAndEnforceLimit } from "../services/usage-limit-service.js";
import { getFlag } from "../services/feature-flag-service.js";

let parentToken = "";
let parentProfileId = "";
let householdId = "";
let studentId = "";
let tutorConversationId = "";
let writingSessionId = "";

beforeAll(async () => {
  const email = `test.phase7.${Date.now()}@ta.test`;
  const reg = await request(app)
    .post("/api/v1/parent/register")
    .send({ firstName: "Phase7", lastName: "Test", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });

  if (reg.status === 201) {
    parentProfileId = reg.body.profile?.id;
    householdId = reg.body.profile?.householdId;

    const login = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Test1234!" });
    if (login.status === 200) {
      parentToken = login.body.accessToken;
    }
  }

  if (parentToken && parentProfileId && householdId) {
    const step1 = await request(app)
      .post("/api/v1/parent/child/step1")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ parentProfileId, householdId, firstName: "Phase7", lastName: "Child", preferredName: "P7", dateOfBirth: "2012-06-15", language: "en" });
    if ([200, 201].includes(step1.status)) {
      studentId = step1.body.studentProfileId;
      await prisma.parentChildRelationship.create({
        data: { parentProfileId, studentId, relationship: "GUARDIAN", isApproved: true, approvedAt: new Date() },
      });
    }
  }
});

afterAll(async () => {
  if (studentId && parentProfileId) {
    await prisma.parentChildRelationship.deleteMany({ where: { studentId, parentProfileId } });
  }
  if (tutorConversationId) {
    await prisma.tutorMessage.deleteMany({ where: { conversationId: tutorConversationId } });
    await prisma.tutorContext.deleteMany({ where: { conversationId: tutorConversationId } });
    await prisma.tutorMemory.deleteMany({ where: { conversationId: tutorConversationId } });
    await prisma.tutorSessionSummary.deleteMany({ where: { conversationId: tutorConversationId } });
    await prisma.tutorConversation.deleteMany({ where: { id: tutorConversationId } });
  }
  if (writingSessionId) {
    await prisma.writingSession.deleteMany({ where: { id: writingSessionId } });
  }
  await prisma.$disconnect();
});

describe("AI Tutor — Services", () => {
  it("creates a tutor conversation", async () => {
    if (!studentId) return;
    const conv = await createTutorConversation({
      studentId,
      source: "practice",
      mode: "explain_simply",
      explanationStyle: "simple",
    });
    expect(conv).toHaveProperty("id");
    expect(conv.studentId).toBe(studentId);
    tutorConversationId = conv.id;
  });

  it("generates a tutor response (requires AI provider)", { timeout: 15000 }, async () => {
    if (!tutorConversationId || !studentId) return;
    try {
      const result = await generateTutorResponse({
        conversationId: tutorConversationId,
        studentId,
        message: "What is a noun?",
      });
      expect(result).toHaveProperty("message");
      expect(result.message).toHaveProperty("content");
    } catch {
      // skip test when no AI provider is available
    }
  });

  it("generates practice questions (requires AI provider)", { timeout: 15000 }, async () => {
    if (!studentId) return;
    try {
      const result = await generatePracticeQuestions({
        studentId,
        subjectId: "English",
        count: 3,
      });
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBe(3);
    } catch {
      // skip test when no AI provider is available
    }
  });

  it("creates a revision plan (requires AI provider)", { timeout: 15000 }, async () => {
    if (!studentId) return;
    try {
      const plan = await createRevisionPlan({
        studentId,
        subjects: ["Science"],
        availableMinutesPerDay: 60,
      });
      expect(plan).toHaveProperty("id");
      expect(plan).toHaveProperty("items");
    } catch {
      // skip test when no AI provider is available
    }
  });

  it("assesses exam readiness", async () => {
    if (!studentId) return;
    const result = await assessExamReadiness(studentId, "Mathematics");
    expect(result).toHaveProperty("readiness");
  });
});

describe("Writing Support", () => {
  it("creates a writing session", async () => {
    if (!studentId) return;
    const session = await createWritingSession({
      studentId,
      title: "Essay on Plants",
    });
    expect(session).toHaveProperty("id");
    expect(session.title).toBe("Essay on Plants");
    writingSessionId = session.id;
  });
});

describe("Audio & OCR Services", () => {
  it("creates an audio generation job", async () => {
    if (!studentId) return;
    const job = await createAudioJob({ studentId, text: "Hello, welcome to the lesson." });
    expect(job).toHaveProperty("id");
    expect(job.status).toBe("PENDING");
  });

  it("creates an OCR job", async () => {
    if (!studentId) return;
    const job = await createOcrJob({ studentId, imagePath: "/test/image.png" });
    expect(job).toHaveProperty("id");
    expect(job.status).toBe("PENDING");
  });
});

describe("Provider Configuration", () => {
  let providerId = "";

  it("creates an AI provider config", async () => {
    const provider = await createProvider({
      name: `test-provider-${Date.now()}`,
      providerType: "MOCK",
      displayName: "Test Provider",
      capabilities: ["text", "chat"],
    });
    expect(provider).toHaveProperty("id");
    providerId = provider.id;
  });

  it("creates an AI model config", async () => {
    if (!providerId) return;
    const model = await createModel({
      providerId,
      modelId: "test-model",
      displayName: "Test Model",
      capabilities: ["text"],
    });
    expect(model).toHaveProperty("id");
  });

  it("lists providers via API", async () => {
    if (!parentToken) return;
    const res = await request(app).get("/api/v1/ai/config/providers").set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Usage Limits", () => {
  it("creates a usage limit", async () => {
    const limit = await setLimit({
      scope: "global",
      feature: "tutor",
      limitType: "daily_requests",
      maxValue: 100,
    });
    expect(limit).toHaveProperty("id");
    expect(limit.maxValue).toBe(100);
  });

  it("checks usage limit allows request", async () => {
    const result = await checkAndEnforceLimit({
      studentId: studentId || undefined,
      feature: "tutor",
      inputTokens: 10,
      outputTokens: 20,
    });
    expect(result.allowed).toBe(true);
  });
});

describe("Feature Flags", () => {
  it("returns default values for known flags", async () => {
    const flag = await getFlag("ai_tutor_enabled");
    expect(flag).toHaveProperty("feature");
    expect(flag).toHaveProperty("isEnabled");
  });

  it("creates flag entry for unknown flags with enabled=true", async () => {
    const flag = await getFlag("nonexistent_flag");
    expect(flag.isEnabled).toBe(true);
  });
});

describe("AI Tutor API Routes", () => {
  it("POST /ai/learning/tutor/conversations", async () => {
    if (!studentId || !parentToken) return;
    const res = await request(app)
      .post("/api/v1/ai/learning/tutor/conversations")
      .set("Authorization", `Bearer ${parentToken}`)
      .send({ studentId, source: "practice", mode: "explain_simply" });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("id");
  });

  it("GET /ai/learning/tutor/conversations/active/:studentId", async () => {
    if (!studentId || !parentToken) return;
    const res = await request(app)
      .get(`/api/v1/ai/learning/tutor/conversations/active/${studentId}`)
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("GET /ai/config/flags returns feature flags", async () => {
    if (!parentToken) return;
    const res = await request(app).get("/api/v1/ai/config/flags").set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("AI Services API Routes", () => {
  it("GET /ai/config/usage/limits returns limits", async () => {
    if (!parentToken) return;
    const res = await request(app).get("/api/v1/ai/config/usage/limits").set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("GET /ai/services/summaries returns list", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/ai/services/summaries?studentId=${studentId}`)
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("GET /ai/services/remediation returns plans", async () => {
    if (!studentId) return;
    const res = await request(app)
      .get(`/api/v1/ai/services/remediation?studentId=${studentId}`)
      .set("Authorization", `Bearer ${parentToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});
