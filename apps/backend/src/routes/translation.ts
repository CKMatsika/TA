import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";

const router = Router();

router.get("/", async (req: TenantRequest, res: Response) => {
  const where: any = {};
  if (req.query.targetLocale) where.targetLocale = req.query.targetLocale;
  if (req.query.status) where.status = req.query.status;
  if (req.query.sourceLessonId) where.sourceLessonId = req.query.sourceLessonId;
  const translations = await prisma.translation.findMany({
    where,
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
    orderBy: { updatedAt: "desc" },
  });
  res.json(translations);
});

router.get("/:id", async (req: TenantRequest, res: Response) => {
  const translation = await prisma.translation.findUnique({
    where: { id: req.params.id },
    include: { versions: { orderBy: { version: "desc" } } },
  });
  if (!translation) return res.status(404).json({ error: "Translation not found" });
  res.json(translation);
});

router.post("/", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "TRANSLATOR"), async (req: TenantRequest, res: Response) => {
  const { sourceLessonId, sourceLocale, targetLocale } = req.body;
  const existing = await prisma.translation.findUnique({
    where: { sourceLessonId_targetLocale: { sourceLessonId, targetLocale } },
  });
  if (existing) return res.status(409).json({ error: "Translation already exists for this locale" });
  const translation = await prisma.translation.create({
    data: { sourceLessonId, sourceLocale, targetLocale },
  });
  await prisma.translationVersion.create({
    data: {
      translationId: translation.id,
      version: 1,
      contentJson: "{}",
      changeNotes: "Initial creation",
      createdById: req.user!.sub,
    },
  });
  res.status(201).json(translation);
});

router.put("/:id/content", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "TRANSLATOR"), async (req: TenantRequest, res: Response) => {
  const translation = await prisma.translation.findUnique({ where: { id: req.params.id } });
  if (!translation) return res.status(404).json({ error: "Translation not found" });
  if (translation.isOutdated) return res.status(409).json({ error: "Translation is outdated; source lesson updated" });
  const updated = await prisma.translation.update({
    where: { id: req.params.id },
    data: {
      contentJson: req.body.contentJson,
      status: "IN_PROGRESS",
      translatedVersion: { increment: 1 },
      translatorId: req.user!.sub,
    },
  });
  await prisma.translationVersion.create({
    data: {
      translationId: req.params.id,
      version: updated.translatedVersion,
      contentJson: req.body.contentJson,
      changeNotes: req.body.changeNotes,
      createdById: req.user!.sub,
    },
  });
  res.json(updated);
});

router.put("/:id/status", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "TRANSLATOR", "LANGUAGE_REVIEWER"), async (req: TenantRequest, res: Response) => {
  const { status, qualityStatus, qualityChecks } = req.body;
  const data: any = { status };
  if (qualityStatus) data.qualityStatus = qualityStatus;
  if (qualityChecks) data.qualityChecks = JSON.stringify(qualityChecks);
  if (status === "PUBLISHED") data.publishedAt = new Date();
  if (status === "LANGUAGE_REVIEW") data.languageReviewerId = req.user!.sub;
  if (status === "SUBJECT_REVIEW") data.subjectReviewerId = req.user!.sub;
  if (status === "APPROVED" || status === "PUBLISHED") data.publisherId = req.user!.sub;
  const translation = await prisma.translation.update({
    where: { id: req.params.id },
    data,
  });
  res.json(translation);
});

router.post("/:id/mark-outdated", requireRole("SUPER_ADMIN", "CONTENT_ADMIN"), async (req: TenantRequest, res: Response) => {
  const translation = await prisma.translation.update({
    where: { id: req.params.id },
    data: { isOutdated: true, status: "CHANGES_REQUESTED" },
  });
  res.json(translation);
});

router.get("/terminology", async (req: TenantRequest, res: Response) => {
  const where: any = {};
  if (req.query.language) where.language = req.query.language;
  if (req.query.countryCode) where.countryCode = req.query.countryCode;
  if (req.query.curriculumCode) where.curriculumCode = req.query.curriculumCode;
  const entries = await prisma.terminologyEntry.findMany({ where, orderBy: { term: "asc" } });
  res.json(entries);
});

router.post("/terminology", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "TRANSLATOR"), async (req: TenantRequest, res: Response) => {
  const entry = await prisma.terminologyEntry.create({ data: req.body });
  res.status(201).json(entry);
});

router.put("/terminology/:id", requireRole("SUPER_ADMIN", "CONTENT_ADMIN", "LANGUAGE_REVIEWER"), async (req: TenantRequest, res: Response) => {
  const entry = await prisma.terminologyEntry.update({
    where: { id: req.params.id },
    data: { ...req.body, version: { increment: 1 } },
  });
  res.json(entry);
});

export default router;
