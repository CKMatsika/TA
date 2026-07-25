import { Router } from "express";
import * as notificationService from "../services/notification-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.get("/notifications", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, studentId, userType, unreadOnly } = req.query;
    const notifications = await notificationService.listNotifications({
      userId: userId as string,
      studentId: studentId as string,
      userType: userType as string,
      unreadOnly: unreadOnly === "true",
    });
    res.json(notifications);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.get("/notifications/unread-count", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, studentId } = req.query;
    const count = await notificationService.getUnreadCount({
      userId: userId as string,
      studentId: studentId as string,
    });
    res.json({ count });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/notifications/:id/read", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const notif = await notificationService.markRead(req.params.id);
    res.json(notif);
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

router.put("/notifications/read-all", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { userId, studentId } = req.body;
    await notificationService.markAllRead({ userId, studentId });
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

export default router;
