import { Router } from "express";
import * as repo from "../services/resource-repository.js";

const router = Router();

router.get("/", async (req, res) => {
  try {
    const { resourceType, subjectId, creatorId, status, reviewStatus, reviewerId, schoolId, page, pageSize } = req.query;
    const result = await repo.listResources({
      resourceType: resourceType as string,
      subjectId: subjectId as string,
      creatorId: creatorId as string,
      status: (status as string) ?? "IN_REVIEW",
      reviewStatus: (reviewStatus as string) ?? "PENDING",
      page: page ? parseInt(page as string) : 1,
      pageSize: pageSize ? parseInt(pageSize as string) : 20,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
