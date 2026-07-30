import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";

const router = Router();

router.get("/", async (req: TenantRequest, res: Response) => {
  const where: any = {};
  if (req.query.sourceAuthorityId) where.sourceAuthorityId = req.query.sourceAuthorityId;
  if (req.query.targetAuthorityId) where.targetAuthorityId = req.query.targetAuthorityId;
  if (req.query.approvalStatus) where.approvalStatus = req.query.approvalStatus;
  const mappings = await prisma.curriculumObjectiveMapping.findMany({
    where,
    include: {
      sourceAuthority: { select: { name: true, code: true } },
      targetAuthority: { select: { name: true, code: true } },
    },
    orderBy: { updatedAt: "desc" },
  });
  res.json(mappings);
});

router.post("/", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "SUBJECT_SPECIALIST"), async (req: TenantRequest, res: Response) => {
  const existing = await prisma.curriculumObjectiveMapping.findUnique({
    where: {
      sourceAuthorityId_sourceObjectiveId_targetAuthorityId_targetObjectiveId: {
        sourceAuthorityId: req.body.sourceAuthorityId,
        sourceObjectiveId: req.body.sourceObjectiveId,
        targetAuthorityId: req.body.targetAuthorityId,
        targetObjectiveId: req.body.targetObjectiveId,
      },
    },
  });
  if (existing) return res.status(409).json({ error: "Mapping already exists" });
  const mapping = await prisma.curriculumObjectiveMapping.create({
    data: { ...req.body, approvalStatus: "PENDING" },
  });
  res.status(201).json(mapping);
});

router.put("/:id", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "SUBJECT_SPECIALIST"), async (req: TenantRequest, res: Response) => {
  const mapping = await prisma.curriculumObjectiveMapping.update({
    where: { id: req.params.id },
    data: req.body,
  });
  res.json(mapping);
});

router.put("/:id/approve", requireRole("SUPER_ADMIN", "CONTENT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const mapping = await prisma.curriculumObjectiveMapping.update({
    where: { id: req.params.id },
    data: { approvalStatus: "APPROVED", reviewerId: req.user!.sub },
  });
  res.json(mapping);
});

router.delete("/:id", requireRole("SUPER_ADMIN", "CONTENT_ADMIN"), async (req: TenantRequest, res: Response) => {
  await prisma.curriculumObjectiveMapping.delete({ where: { id: req.params.id } });
  res.json({ status: "deleted" });
});

router.post("/transfers", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "TEACHER"), async (req: TenantRequest, res: Response) => {
  const transfer = await prisma.learnerCurriculumTransfer.create({ data: req.body });
  res.status(201).json(transfer);
});

router.get("/transfers/:studentId", async (req: TenantRequest, res: Response) => {
  const transfers = await prisma.learnerCurriculumTransfer.findMany({
    where: { studentId: req.params.studentId },
    orderBy: { createdAt: "desc" },
  });
  res.json(transfers);
});

export default router;
