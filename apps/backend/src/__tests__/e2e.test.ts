import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../app.js";
import prisma from "../services/database.js";

let authToken = "";
let householdId = "";
let parentProfileId = "";
let parentEmail = "";

beforeAll(async () => {
  parentEmail = `e2e.parent.${Date.now()}@ta.test`;

  const reg = await request(app)
    .post("/api/v1/parent/register")
    .send({ firstName: "E2E", lastName: "Test", email: parentEmail, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
  if (reg.status === 201) {
    parentProfileId = reg.body.profile?.id || "";
    householdId = reg.body.profile?.householdId || "";
  }

  const login = await request(app)
    .post("/api/v1/auth/login")
    .send({ email: parentEmail, password: "Test1234!" });
  if (login.status === 200) {
    authToken = login.body.accessToken || "";
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe("E2E: Auth flow", () => {
  it("registers a parent", async () => {
    const email = `e2e.auth.${Date.now()}@ta.test`;
    const res = await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Auth", lastName: "Test", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty("profile");
  });

  it("logs in with valid credentials", async () => {
    const email = `e2e.login.${Date.now()}@ta.test`;
    await request(app)
      .post("/api/v1/parent/register")
      .send({ firstName: "Login", lastName: "Test", email, password: "Test1234!", agreedToTerms: true, agreedToPrivacy: true });
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email, password: "Test1234!" });
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("accessToken");
  });

  it("rejects invalid login", async () => {
    const res = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "nonexistent@ta.test", password: "wrong" });
    expect(res.status).toBe(401);
  });

  it("requires auth for protected endpoints", async () => {
    const res = await request(app).get("/api/v1/classes");
    expect(res.status).toBe(401);
  });

  it("health endpoint returns pass", async () => {
    const res = await request(app).get("/health");
    expect(res.status).toBe(200);
    expect(res.body.status).toBe("pass");
  });

  it("readiness endpoint responds", async () => {
    const res = await request(app).get("/ready");
    expect([200, 503]).toContain(res.status);
  });
});

describe("E2E: API docs", () => {
  it("serves swagger UI", async () => {
    const res = await request(app).get("/api-docs/");
    expect(res.status).toBe(200);
    expect(res.text).toContain("swagger");
  });
});

describe("E2E: Parent profile", () => {
  it("GET /parent/profile with auth", async () => {
    if (!authToken) return;
    const res = await request(app)
      .get("/api/v1/parent/profile")
      .set("Authorization", `Bearer ${authToken}`);
    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty("id");
  });

  it("rejects parent profile without auth", async () => {
    const res = await request(app).get("/api/v1/parent/profile");
    expect(res.status).toBe(401);
  });
});

describe("E2E: Security headers", () => {
  it("includes helmet headers", async () => {
    const res = await request(app).get("/health");
    expect(res.headers).toHaveProperty("x-content-type-options", "nosniff");
    expect(res.headers).toHaveProperty("x-frame-options");
    expect(res.headers).toHaveProperty("x-download-options", "noopen");
  });
});
