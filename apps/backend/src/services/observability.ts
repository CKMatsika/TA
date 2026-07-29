import pino from "pino";
import pinoHttp from "pino-http";
import { v4 as uuidv4 } from "uuid";
import type { Request, Response, NextFunction } from "express";

const isDev = process.env.NODE_ENV !== "production" && process.env.NODE_ENV !== "test";

export const logger = pino({
  level: process.env.LOG_LEVEL ?? (isDev ? "debug" : "info"),
  transport: isDev ? { target: "pino-pretty", options: { colorize: true } } : undefined,
  redact: ["req.headers.authorization", "req.headers.cookie", "body.password", "body.temporaryPin"],
});

export const httpLogger = pinoHttp({
  logger,
  autoLogging: { ignore: (req) => (req as any).originalUrl === "/health" },
  genReqId: () => uuidv4(),
  customReceivedMessage: (req) => `--> ${req.method} ${req.url}`,
  customSuccessMessage: (req, res) => `<-- ${req.method} ${req.url} ${res.statusCode}`,
  customErrorMessage: (req, res, err) => `<-- ${req.method} ${req.url} ${res.statusCode} ${err.message}`,
});

export function requestIdMiddleware(req: Request, _res: Response, next: NextFunction) {
  req.headers["x-request-id"] = req.headers["x-request-id"] || uuidv4();
  next();
}

export function performanceTiming(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const originalEnd = res.end.bind(res);
  res.end = function (...args: any[]) {
    const duration = Date.now() - start;
    res.setHeader("X-Response-Time", `${duration}ms`);
    logger.debug({ method: req.method, url: req.url, duration }, "request timing");
    return originalEnd(...args);
  } as typeof res.end;
  next();
}

export function slowQueryLogger(durationMs: number, query: string, params?: any[]) {
  const threshold = parseInt(process.env.SLOW_QUERY_THRESHOLD_MS ?? "500", 10);
  if (durationMs > threshold) {
    logger.warn({ durationMs, query, params }, "slow query detected");
  }
}
