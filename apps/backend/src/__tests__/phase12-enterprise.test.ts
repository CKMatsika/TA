import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";
import request from "supertest";
import app from "../app.js";
import { prisma } from "../services/database.js";
import { v4 as uuid } from "uuid";
import jwt from "jsonwebtoken";

const JWT_SECRET = process.env.JWT_SECRET || "teacher-assistant-secret-change-in-production";

function makeToken(overrides: Record<string, string> = {}) {
  return jwt.sign(
    { sub: overrides.sub || uuid(), email: overrides.email || "admin@ta.test", role: overrides.role || "PLATFORM_ADMIN", name: overrides.name || "Admin" },
    JWT_SECRET,
    { expiresIn: "1h" }
  );
}

const adminToken = makeToken();
const countryAdminToken = makeToken({ role: "COUNTRY_ADMIN" });
const teacherToken = makeToken({ role: "TEACHER" });

describe("Phase 12 — Enterprise Admin", () => {
  vi.setConfig({ testTimeout: 30000 });
  beforeAll(async () => {
    // Clean up any leftover data from prior runs
    await prisma.tenant.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.curriculumAuthority.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.geographicArea.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.countryConfiguration.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
  });

  afterAll(async () => {
    await prisma.tenant.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.curriculumAuthority.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.geographicArea.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
    await prisma.countryConfiguration.deleteMany({ where: { countryCode: { in: ["TX", "TY"] } } });
  });

  it("rejects unauthenticated requests to enterprise routes", async () => {
    const res = await request(app).get("/api/v1/enterprise/countries");
    expect(res.status).toBe(401);
  });

  it("lists countries (empty or seeded)", async () => {
    const res = await request(app).get("/api/v1/enterprise/countries").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("creates a country configuration", async () => {
    const res = await request(app).post("/api/v1/enterprise/countries")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ countryCode: "TX", countryName: "Testland", defaultLanguage: "en", supportedLanguages: ["en"], timezone: "UTC", currency: "TST", currencySymbol: "T$", termCount: 3 });
    expect(res.status).toBe(201);
    expect(res.body.countryCode).toBe("TX");
  });

  it("gets a country by code", async () => {
    const res = await request(app).get("/api/v1/enterprise/countries/TX").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.countryName).toBe("Testland");
  });

  it("creates a geographic area", async () => {
    const res = await request(app).post("/api/v1/enterprise/countries/TX/areas")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ type: "PROVINCE", code: "TX-PR-01", officialName: "Test Province" });
    expect(res.status).toBe(201);
  });

  it("lists geographic areas", async () => {
    const res = await request(app).get("/api/v1/enterprise/countries/TX/areas").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("creates a curriculum authority", async () => {
    const res = await request(app).post("/api/v1/enterprise/countries/TX/curricula")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ name: "Test Examination Board", code: "TEB-TX", authorityType: "EXAMINATION_BOARD", description: "Test board" });
    expect(res.status).toBe(201);
    expect(res.body.code).toBe("TEB-TX");
  });

  it("creates a tenant", async () => {
    const res = await request(app).post("/api/v1/enterprise/tenants")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ tenantType: "GOVERNMENT_MINISTRY", countryCode: "TX", organizationName: "Test Ministry", organizationSlug: "test-moe-tx" });
    expect(res.status).toBe(201);
  });

  it("lists tenants", async () => {
    const res = await request(app).get("/api/v1/enterprise/tenants").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("rejects country creation by non-admin", async () => {
    const res = await request(app).post("/api/v1/enterprise/countries")
      .set("Authorization", `Bearer ${teacherToken}`)
      .send({ countryCode: "TY", countryName: "Rejectland" });
    expect(res.status).toBe(403);
  });

  it("requires tenant slug header for tenant-scoped routes", async () => {
    const res = await request(app).get("/api/v1/partner-api/keys").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(400);
  });
});

describe("Phase 12 — Translation Workflow", () => {
  it("returns empty translations list", async () => {
    const res = await request(app).get("/api/v1/translations").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });
});

describe("Phase 12 — Voucher Redemption", () => {
  it("rejects redemption without code", async () => {
    const res = await request(app).post("/api/v1/vouchers/redeem")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ householdId: uuid() });
    expect(res.status).toBe(400);
  });

  it("rejects invalid voucher code", async () => {
    const res = await request(app).post("/api/v1/vouchers/redeem")
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ code: "TA-INVALID-1234", householdId: uuid() });
    expect(res.status).toBe(404);
  });

  it("checks voucher validity", async () => {
    const res = await request(app).get("/api/v1/vouchers/check/TA-INVALID-1234").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(res.body.valid).toBe(false);
  });
});

describe("Phase 12 — Policies", () => {
  it("lists policies", async () => {
    const res = await request(app).get("/api/v1/policies").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
  });

  it("lists user acceptances", async () => {
    const res = await request(app).get("/api/v1/policies/user/acceptances").set("Authorization", `Bearer ${adminToken}`);
    expect(res.status).toBe(200);
  });
});
