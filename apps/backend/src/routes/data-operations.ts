import { Router, Response } from "express";
import { TenantRequest } from "../middleware/tenant.js";
import { requireRole } from "../middleware/auth-middleware.js";
import { prisma } from "../services/database.js";
import { logTenantAudit } from "../services/tenant-service.js";

const router = Router();

router.get("/exports", async (req: TenantRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const exports = await prisma.dataExportJob.findMany({
    where: { tenantId: req.tenant!.tenantId },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.dataExportJob.count({
    where: { tenantId: req.tenant!.tenantId },
  });
  res.json({ exports, total, page, totalPages: Math.ceil(total / limit) });
});

router.post("/exports", async (req: TenantRequest, res: Response) => {
  const job = await prisma.dataExportJob.create({
    data: {
      tenantId: req.tenant!.tenantId,
      requestedBy: req.user!.sub,
      exportType: req.body.exportType,
      format: req.body.format || "json",
      filters: JSON.stringify(req.body.filters || {}),
    },
  });
  await logTenantAudit(req.tenant!.tenantId, "data_export.requested", { exportType: req.body.exportType, jobId: job.id }, req.user?.sub);
  res.status(201).json(job);
});

router.get("/imports", async (req: TenantRequest, res: Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const imports = await prisma.dataImportJob.findMany({
    where: { tenantId: req.tenant!.tenantId },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * limit,
    take: limit,
  });
  const total = await prisma.dataImportJob.count({
    where: { tenantId: req.tenant!.tenantId },
  });
  res.json({ imports, total, page, totalPages: Math.ceil(total / limit) });
});

router.post("/imports", async (req: TenantRequest, res: Response) => {
  const job = await prisma.dataImportJob.create({
    data: {
      tenantId: req.tenant!.tenantId,
      requestedBy: req.user!.sub,
      importType: req.body.importType,
      fileName: req.body.fileName,
      fileSize: req.body.fileSize || 0,
      dryRun: req.body.dryRun ?? true,
    },
  });
  await logTenantAudit(req.tenant!.tenantId, "data_import.requested", { importType: req.body.importType, jobId: job.id }, req.user?.sub);
  res.status(201).json(job);
});

export default router;
