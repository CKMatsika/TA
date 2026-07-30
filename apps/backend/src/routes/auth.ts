import { Router } from "express";
import * as authService from "../services/auth-service.js";
import { requireAuth, AuthenticatedRequest } from "../middleware/auth-middleware.js";

const router = Router();

router.post("/register", async (req, res) => {
  try {
    const { name, email, password, role, school, tenantSlug } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: "Name, email, and password are required" });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters" });
    }
    const result = await authService.register({ name, email, password, role, school, tenantSlug });
    res.status(201).json(result);
  } catch (err) {
    const message = (err as Error).message;
    if (message.includes("already registered")) return res.status(409).json({ error: message });
    res.status(500).json({ error: message });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: "Email and password are required" });
    }
    const result = await authService.login({
      email,
      password,
      userAgent: req.headers["user-agent"],
      ipAddress: req.ip,
    });
    res.json(result);
  } catch (err) {
    const message = (err as Error).message;
    if (message.includes("Invalid")) return res.status(401).json({ error: message });
    res.status(500).json({ error: message });
  }
});

router.post("/refresh", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return res.status(400).json({ error: "Refresh token is required" });
    const result = await authService.refresh(refreshToken);
    res.json(result);
  } catch (err) {
    res.status(401).json({ error: (err as Error).message });
  }
});

router.post("/logout", async (req, res) => {
  try {
    const { refreshToken } = req.body;
    if (refreshToken) await authService.logout(refreshToken);
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
  }
});

router.post("/logout-all", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await authService.logoutAll(req.user!.sub);
    res.json({ ok: true });
  } catch {
    res.json({ ok: true });
  }
});

router.get("/me", requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await authService.getMe(req.user!.sub);
    res.json(user);
  } catch (err) {
    res.status(404).json({ error: (err as Error).message });
  }
});

export default router;
