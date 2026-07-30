import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireAuth } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";

const router = Router();

router.post("/redeem", requireAuth, async (req: TenantRequest, res: Response) => {
  try {
    const { code, householdId } = req.body;
    if (!code || !householdId) return res.status(400).json({ error: "code and householdId are required" });

    const codeHash = simpleHash(code.toUpperCase().trim());
    const voucher = await prisma.accessVoucher.findUnique({
      where: { codeHash },
      include: {
        programme: { select: { name: true, isActive: true } },
        redemptions: true,
      },
    });

    if (!voucher) return res.status(404).json({ error: "Invalid voucher code" });
    if (voucher.status !== "ACTIVE") return res.status(400).json({ error: "Voucher is no longer active" });
    if (voucher.expiryDate && new Date(voucher.expiryDate) < new Date()) return res.status(400).json({ error: "Voucher has expired" });
    if (!voucher.programme?.isActive) return res.status(400).json({ error: "Associated programme is no longer active" });

    const redemptionCount = voucher.redemptions.length;
    if (redemptionCount >= voucher.maxRedemptions) return res.status(400).json({ error: "Voucher has reached maximum redemptions" });

    if (voucher.householdLimit) {
      const householdRedemptions = voucher.redemptions.filter(r => r.householdId === householdId).length;
      if (householdRedemptions >= voucher.householdLimit) return res.status(400).json({ error: "Household has reached voucher limit" });
    }

    const existing = await prisma.voucherRedemption.findFirst({
      where: { voucherId: voucher.id, householdId },
    });
    if (existing) return res.status(409).json({ error: "Voucher already redeemed by this household" });

    const redemption = await prisma.voucherRedemption.create({
      data: {
        voucherId: voucher.id,
        householdId,
        redeemedBy: req.user!.sub,
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
        idempotencyKey: req.headers["idempotency-key"] as string || undefined,
      },
    });

    const totalRedemptions = redemptionCount + 1;
    if (totalRedemptions >= voucher.maxRedemptions) {
      await prisma.accessVoucher.update({
        where: { id: voucher.id },
        data: { status: "REDEEMED" },
      });
    }

    res.status(201).json({
      redemption: { id: redemption.id, redeemedAt: redemption.redeemedAt },
      programme: voucher.programme?.name,
    });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/status/:householdId", requireAuth, async (req: TenantRequest, res: Response) => {
  const redemptions = await prisma.voucherRedemption.findMany({
    where: { householdId: req.params.householdId },
    include: {
      voucher: {
        select: {
          codePrefix: true,
          campaign: true,
          status: true,
          programme: { select: { name: true, tenant: { select: { organizationName: true } } } },
        },
      },
    },
    orderBy: { redeemedAt: "desc" },
  });
  res.json(redemptions.map(r => ({
    id: r.id,
    code: `TA-${r.voucher.codePrefix}...`,
    programme: r.voucher.programme?.name,
    sponsor: r.voucher.programme?.tenant?.organizationName,
    campaign: r.voucher.campaign,
    redeemedAt: r.redeemedAt,
    status: r.voucher.status,
  })));
});

router.get("/check/:code", requireAuth, async (req: TenantRequest, res: Response) => {
  const codeHash = simpleHash(req.params.code.toUpperCase().trim());
  const voucher = await prisma.accessVoucher.findUnique({
    where: { codeHash },
    select: {
      status: true,
      maxRedemptions: true,
      campaign: true,
      programme: { select: { name: true, isActive: true } },
      _count: { select: { redemptions: true } },
    },
  });

  if (!voucher) return res.json({ valid: false, reason: "Not found" });
  if (voucher.status !== "ACTIVE") return res.json({ valid: false, reason: `Status: ${voucher.status}` });
  if (!voucher.programme?.isActive) return res.json({ valid: false, reason: "Programme inactive" });

  res.json({
    valid: true,
    programme: voucher.programme.name,
    campaign: voucher.campaign,
    remaining: voucher.maxRedemptions - voucher._count.redemptions,
  });
});

function simpleHash(s: string): string {
  let hash = 0;
  for (let i = 0; i < s.length; i++) {
    hash = ((hash << 5) - hash) + s.charCodeAt(i);
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

export default router;
