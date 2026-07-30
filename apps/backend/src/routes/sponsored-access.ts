import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";
import { v4 as uuid } from "uuid";

const router = Router();

router.get("/programmes", async (req: TenantRequest, res: Response) => {
  const where: any = { tenantId: req.tenant!.tenantId };
  if (req.query.isActive !== undefined) where.isActive = req.query.isActive === "true";
  const programmes = await prisma.sponsoredProgramme.findMany({
    where,
    include: { _count: { select: { vouchers: true } } },
    orderBy: { createdAt: "desc" },
  });
  res.json(programmes);
});

router.post("/programmes", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const programme = await prisma.sponsoredProgramme.create({
    data: { ...req.body, tenantId: req.tenant!.tenantId },
  });
  res.status(201).json(programme);
});

router.post("/programmes/:id/vouchers", requireRole("PLATFORM_ADMIN", "COUNTRY_ADMIN", "TENANT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const { count = 1, maxRedemptions = 1, campaign, expiryDate } = req.body;
  const vouchers = [];
  for (let i = 0; i < count; i++) {
    const code = generateVoucherCode();
    const voucher = await prisma.accessVoucher.create({
      data: {
        programmeId: req.params.id,
        tenantId: req.tenant!.tenantId,
        codeHash: hashCode(code),
        codePrefix: code.substring(0, 8),
        maxRedemptions,
        campaign,
        expiryDate: expiryDate ? new Date(expiryDate) : undefined,
      },
    });
    vouchers.push({ id: voucher.id, code });
  }
  res.status(201).json({ vouchers, count });
});

router.get("/vouchers", async (req: TenantRequest, res: Response) => {
  const where: any = { tenantId: req.tenant!.tenantId };
  if (req.query.status) where.status = req.query.status;
  if (req.query.campaign) where.campaign = req.query.campaign;
  const vouchers = await prisma.accessVoucher.findMany({
    where,
    include: { _count: { select: { redemptions: true } } },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  res.json(vouchers.map(v => ({
    ...v,
    codeHash: undefined,
  })));
});

function generateVoucherCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "TA-";
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 4; j++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (i < 2) code += "-";
  }
  return code;
}

function hashCode(code: string): string {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = ((hash << 5) - hash) + code.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export default router;
