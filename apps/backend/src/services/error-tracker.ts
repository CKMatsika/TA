import { logger } from "./observability.js";

export type ErrorSeverity = "low" | "medium" | "high" | "critical";

export interface ErrorEvent {
  message: string;
  severity: ErrorSeverity;
  code?: string;
  stack?: string;
  context?: Record<string, unknown>;
  userId?: string;
  requestId?: string;
}

const errorCounts = new Map<string, number>();
const ERROR_ALERT_THRESHOLD = 10;

export function trackError(event: ErrorEvent): void {
  const key = event.code ?? event.message;
  const count = (errorCounts.get(key) ?? 0) + 1;
  errorCounts.set(key, count);

  const logFn = event.severity === "critical" || event.severity === "high"
    ? logger.error
    : event.severity === "medium"
      ? logger.warn
      : logger.info;

  logFn({ ...event, errorCount: count }, event.message);

  if (count >= ERROR_ALERT_THRESHOLD && count % ERROR_ALERT_THRESHOLD === 0) {
    logger.error({
      ...event,
      errorCount: count,
      alert: true,
    }, `Error threshold reached: ${key} occurred ${count} times`);
  }
}

export function getErrorMetrics(): { key: string; count: number }[] {
  return Array.from(errorCounts.entries())
    .map(([key, count]) => ({ key, count }))
    .sort((a, b) => b.count - a.count);
}

export function getErrorCount(code: string): number {
  return errorCounts.get(code) ?? 0;
}

export function resetErrorMetrics(): void {
  errorCounts.clear();
}
