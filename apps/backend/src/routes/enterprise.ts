import { Router, Response } from "express";
import { TenantRequest, requireTenant } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";
import {
  createTenant,
  activateTenant,
  suspendTenant,
  addTenantMember,
  setTenantEntitlement,
  logTenantAudit,
  createPartnerApiClient,
  createWebhook,
} from "../services/tenant-service.js";

const router = Router();

// ── Country Configuration ──────────────────────────────────────────

router.get("/countries", (_req: TenantRequest, res: Response) => {
  prisma.countryConfiguration.findMany({ orderBy: { countryName: "asc" } }).then(countries => res.json(countries));
});

router.get("/countries/:code", (req: TenantRequest, res: Response) => {
  prisma.countryConfiguration.findUnique({ where: { countryCode: req.params.code } }).then(country => {
    if (!country) return res.status(404).json({ error: "Country not found" });
    res.json(country);
  });
});

router.post("/countries", requireRole("PLATFORM_ADMIN"), async (req: TenantRequest, res: Response) => {
  const { countryCode, countryName, defaultLanguage, supportedLanguages, timezone, currency, currencySymbol, academicYearStart, academicYearEnd, termCount } = req.body;
  const country = await prisma.countryConfiguration.create({
    data: { countryCode, countryName, defaultLanguage, supportedLanguages, timezone, currency, currencySymbol, academicYearStart, academicYearEnd, termCount },
  });
  res.status(201).json(country);
});

router.put("/countries/:code", requireRole("PLATFORM_ADMIN"), async (req: TenantRequest, res: Response) => {
  const country = await prisma.countryConfiguration.update({
    where: { countryCode: req.params.code },
    data: req.body,
  });
  res.json(country);
});

// ── Geographic Areas ───────────────────────────────────────────────

router.get("/countries/:code/areas", (req: TenantRequest, res: Response) => {
  prisma.geographicArea.findMany({
    where: { countryCode: req.params.code },
    orderBy: { sortOrder: "asc" },
  }).then(areas => res.json(areas));
});

router.post("/countries/:code/areas", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const area = await prisma.geographicArea.create({
    data: { ...req.body, countryCode: req.params.code },
  });
  res.status(201).json(area);
});

// ── Curriculum Authorities ─────────────────────────────────────────

router.get("/countries/:code/curricula", (req: TenantRequest, res: Response) => {
  prisma.curriculumAuthority.findMany({
    where: { countryCode: req.params.code },
  }).then(authorities => res.json(authorities));
});

router.post("/countries/:code/curricula", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const authority = await prisma.curriculumAuthority.create({
    data: { ...req.body, countryCode: req.params.code },
  });
  res.status(201).json(authority);
});

// ── Tenant Management ──────────────────────────────────────────────

router.get("/tenants", async (req: TenantRequest, res: Response) => {
  const where: any = {};
  if (req.query.countryCode) where.countryCode = req.query.countryCode;
  if (req.query.status) where.status = req.query.status;
  const tenants = await prisma.tenant.findMany({
    where,
    include: { branding: true, memberships: true, entitlements: true },
    orderBy: { createdAt: "desc" },
  });
  res.json(tenants);
});

router.get("/tenants/:id", async (req: TenantRequest, res: Response) => {
  const tenant = await prisma.tenant.findUnique({
    where: { id: req.params.id },
    include: { branding: true, memberships: true, entitlements: true, partnerClients: { include: { keys: true } }, webhookEndpoints: true, integrations: true },
  });
  if (!tenant) return res.status(404).json({ error: "Tenant not found" });
  res.json(tenant);
});

router.post("/tenants", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const ctx = await createTenant(req.body);
  await logTenantAudit(ctx.tenantId, "tenant.created", { byUserId: req.user?.sub });
  res.status(201).json(ctx);
});

router.post("/tenants/:id/activate", requireRole("PLATFORM_ADMIN"), async (req: TenantRequest, res: Response) => {
  await activateTenant(req.params.id);
  await logTenantAudit(req.params.id, "tenant.activated", { byUserId: req.user?.sub });
  res.json({ status: "activated" });
});

router.post("/tenants/:id/suspend", requireRole("PLATFORM_ADMIN"), async (req: TenantRequest, res: Response) => {
  await suspendTenant(req.params.id, req.body.reason);
  res.json({ status: "suspended" });
});

router.put("/tenants/:id", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const tenant = await prisma.tenant.update({
    where: { id: req.params.id },
    data: req.body,
  });
  await logTenantAudit(req.params.id, "tenant.updated", { byUserId: req.user?.sub });
  res.json(tenant);
});

// ── Tenant Members ─────────────────────────────────────────────────

router.get("/tenants/:id/members", async (req: TenantRequest, res: Response) => {
  const members = await prisma.tenantMembership.findMany({
    where: { tenantId: req.params.id },
  });
  res.json(members);
});

router.post("/tenants/:id/members", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  await addTenantMember(req.params.id, req.body.userId, req.body.role);
  await logTenantAudit(req.params.id, "tenant.member.added", { userId: req.body.userId, role: req.body.role }, req.user?.sub);
  res.status(201).json({ status: "added" });
});

// ── Tenant Branding ────────────────────────────────────────────────

router.put("/tenants/:id/branding", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const branding = await prisma.tenantBranding.upsert({
    where: { tenantId: req.params.id },
    update: req.body,
    create: { tenantId: req.params.id, ...req.body },
  });
  res.json(branding);
});

// ── Tenant Entitlements ────────────────────────────────────────────

router.get("/tenants/:id/entitlements", async (req: TenantRequest, res: Response) => {
  const entitlements = await prisma.tenantEntitlement.findMany({
    where: { tenantId: req.params.id },
  });
  res.json(entitlements);
});

router.put("/tenants/:id/entitlements", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  for (const e of req.body.entitlements) {
    await setTenantEntitlement(req.params.id, e.feature, e.isEnabled, e.quota);
  }
  await logTenantAudit(req.params.id, "tenant.entitlements.updated", { entitlements: req.body.entitlements }, req.user?.sub);
  res.json({ status: "updated" });
});

// ── Partner API Clients ────────────────────────────────────────────

router.get("/tenants/:id/api-clients", async (req: TenantRequest, res: Response) => {
  const clients = await prisma.partnerApiClient.findMany({
    where: { tenantId: req.params.id },
    include: { keys: { select: { id: true, keyPrefix: true, keyLastChars: true, expiresAt: true, revokedAt: true, lastUsedAt: true } } },
  });
  res.json(clients);
});

router.post("/tenants/:id/api-clients", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const result = await createPartnerApiClient(req.params.id, req.body.name, req.body.scopes || []);
  await logTenantAudit(req.params.id, "api_client.created", { name: req.body.name }, req.user?.sub);
  res.status(201).json(result);
});

// ── Webhooks ───────────────────────────────────────────────────────

router.get("/tenants/:id/webhooks", async (req: TenantRequest, res: Response) => {
  const webhooks = await prisma.webhookEndpoint.findMany({
    where: { tenantId: req.params.id },
  });
  res.json(webhooks);
});

router.post("/tenants/:id/webhooks", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const webhook = await createWebhook(req.params.id, req.body.url, req.body.events);
  await logTenantAudit(req.params.id, "webhook.created", { url: req.body.url, events: req.body.events }, req.user?.sub);
  res.status(201).json(webhook);
});

// ── Audit Log ──────────────────────────────────────────────────────

router.get("/tenants/:id/audit", async (req: TenantRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const logs = await prisma.tenantAuditLog.findMany({
    where: { tenantId: req.params.id },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.tenantAuditLog.count({
    where: { tenantId: req.params.id },
  });
  res.json({ logs, total, page, totalPages: Math.ceil(total / limit) });
});

export default router;
