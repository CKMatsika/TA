import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { prisma } from "../services/database.js";
import { revokeApiKey, deliverWebhook, logTenantAudit } from "../services/tenant-service.js";

const router = Router();

router.get("/keys", async (req: TenantRequest, res: Response) => {
  const keys = await prisma.partnerApiKey.findMany({
    where: {
      client: { tenantId: req.tenant!.tenantId },
      revokedAt: null,
    },
    include: {
      client: { select: { name: true, scopes: true, isActive: true } },
    },
  });
  res.json(keys.map(k => ({
    id: k.id,
    clientName: k.client.name,
    keyPrefix: k.keyPrefix,
    keyLastChars: k.keyLastChars,
    expiresAt: k.expiresAt,
    lastUsedAt: k.lastUsedAt,
    scopes: k.client.scopes,
  })));
});

router.post("/keys/revoke", async (req: TenantRequest, res: Response) => {
  const { keyId, reason } = req.body;
  if (!keyId) return res.status(400).json({ error: "keyId required" });
  await revokeApiKey(keyId, reason);
  res.json({ status: "revoked" });
});

router.get("/webhooks", async (req: TenantRequest, res: Response) => {
  const webhooks = await prisma.webhookEndpoint.findMany({
    where: { tenantId: req.tenant!.tenantId },
  });
  res.json(webhooks);
});

router.post("/webhooks/test", async (req: TenantRequest, res: Response) => {
  const { endpointId, eventType } = req.body;
  if (!endpointId || !eventType) return res.status(400).json({ error: "endpointId and eventType required" });
  await deliverWebhook(endpointId, eventType, { test: true, timestamp: new Date().toISOString() });
  res.json({ status: "delivered" });
});

router.get("/audit", async (req: TenantRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 50;
  const logs = await prisma.tenantAuditLog.findMany({
    where: { tenantId: req.tenant!.tenantId },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.tenantAuditLog.count({
    where: { tenantId: req.tenant!.tenantId },
  });
  res.json({ logs, total, page, totalPages: Math.ceil(total / limit) });
});

export default router;
