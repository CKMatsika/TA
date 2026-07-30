import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";
import { logTenantAudit } from "../services/tenant-service.js";

const router = Router();

router.get("/", async (req: TenantRequest, res: Response) => {
  const where: any = {};
  if (req.query.consentType) where.consentType = req.query.consentType;
  if (req.query.tenantId) where.tenantId = req.query.tenantId;
  if (req.query.isActive !== undefined) where.isActive = req.query.isActive === "true";
  const policies = await prisma.policyDocument.findMany({
    where,
    orderBy: [{ consentType: "asc" }, { version: "desc" }],
  });
  res.json(policies);
});

router.get("/:id", async (req: TenantRequest, res: Response) => {
  const policy = await prisma.policyDocument.findUnique({
    where: { id: req.params.id },
    include: { acceptances: { orderBy: { acceptedAt: "desc" }, take: 50 } },
  });
  if (!policy) return res.status(404).json({ error: "Policy not found" });
  res.json(policy);
});

router.post("/", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const existing = await prisma.policyDocument.findFirst({
    where: {
      tenantId: req.body.tenantId ?? null,
      consentType: req.body.consentType,
      version: req.body.version,
      language: req.body.language || "en",
    },
  });
  if (existing) return res.status(409).json({ error: "Policy version already exists for this language" });
  const policy = await prisma.policyDocument.create({
    data: {
      tenantId: req.body.tenantId,
      consentType: req.body.consentType,
      version: req.body.version,
      title: req.body.title,
      content: req.body.content,
      language: req.body.language || "en",
      effectiveDate: new Date(req.body.effectiveDate),
      isActive: req.body.isActive ?? false,
    },
  });
  const auditTenantId = req.body.tenantId || req.tenant?.tenantId;
  if (auditTenantId) await logTenantAudit(auditTenantId, "policy.created", { policyId: policy.id, consentType: req.body.consentType, version: req.body.version }, req.user?.sub);
  res.status(201).json(policy);
});

router.put("/:id/publish", requireRole("PLATFORM_ADMIN", "SUPER_ADMIN", "COUNTRY_ADMIN"), async (req: TenantRequest, res: Response) => {
  const policy = await prisma.policyDocument.findUnique({ where: { id: req.params.id } });
  if (!policy) return res.status(404).json({ error: "Policy not found" });

  await prisma.$transaction(async tx => {
    await tx.policyDocument.updateMany({
      where: { consentType: policy.consentType, tenantId: policy.tenantId, isActive: true },
      data: { isActive: false },
    });
    await tx.policyDocument.update({
      where: { id: req.params.id },
      data: { isActive: true },
    });
  });
  const updated = await prisma.policyDocument.findUnique({ where: { id: req.params.id } });
  const auditTenantId = policy.tenantId || req.tenant?.tenantId;
  if (auditTenantId) await logTenantAudit(auditTenantId, "policy.published", { policyId: req.params.id }, req.user?.sub);
  res.json(updated);
});

router.post("/:id/accept", async (req: TenantRequest, res: Response) => {
  const policy = await prisma.policyDocument.findUnique({ where: { id: req.params.id } });
  if (!policy) return res.status(404).json({ error: "Policy not found" });
  if (!policy.isActive) return res.status(400).json({ error: "Policy is not active" });

  const userId = req.user!.sub;
  const acceptance = await prisma.policyAcceptance.upsert({
    where: { policyId_userId: { policyId: req.params.id, userId } },
    update: { status: "ACCEPTED", acceptedAt: new Date(), withdrawnAt: null, ipAddress: req.ip, userAgent: req.headers["user-agent"] },
    create: {
      policyId: req.params.id,
      userId,
      status: "ACCEPTED",
      ipAddress: req.ip,
      userAgent: req.headers["user-agent"],
      source: req.headers["x-source"] as string || "web",
    },
  });
  res.json(acceptance);
});

router.post("/:id/withdraw", async (req: TenantRequest, res: Response) => {
  const userId = req.user!.sub;
  const acceptance = await prisma.policyAcceptance.update({
    where: { policyId_userId: { policyId: req.params.id, userId } },
    data: { status: "WITHDRAWN", withdrawnAt: new Date() },
  });
  res.json(acceptance);
});

router.get("/user/acceptances", async (req: TenantRequest, res: Response) => {
  const userId = req.user!.sub;
  const acceptances = await prisma.policyAcceptance.findMany({
    where: { userId },
    include: { policy: true },
    orderBy: { acceptedAt: "desc" },
  });
  res.json(acceptances);
});

router.get("/pending/:userId", async (req: TenantRequest, res: Response) => {
  const activePolicies = await prisma.policyDocument.findMany({
    where: { isActive: true },
  });
  const accepted = await prisma.policyAcceptance.findMany({
    where: { userId: req.params.userId, status: "ACCEPTED" },
    select: { policyId: true },
  });
  const acceptedIds = new Set(accepted.map(a => a.policyId));
  const pending = activePolicies.filter(p => !acceptedIds.has(p.id) && (p.tenantId === null || p.tenantId === req.tenant?.tenantId));
  res.json(pending);
});

export default router;
