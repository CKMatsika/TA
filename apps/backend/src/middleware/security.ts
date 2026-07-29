import helmet from "helmet";
import type { Request, Response, NextFunction } from "express";

export const securityHeaders = helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
});

export function corsFromEnv(req: Request, res: Response, next: NextFunction) {
  const allowedOrigin = process.env.CORS_ORIGIN ?? "*";
  if (allowedOrigin !== "*") {
    const origin = req.headers.origin;
    const origins = allowedOrigin.split(",").map((o) => o.trim());
    if (origin && origins.includes(origin)) {
      res.setHeader("Access-Control-Allow-Origin", origin);
    }
  }
  next();
}
