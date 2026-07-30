import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./auth-middleware.js";
import { resolveTenantBySlug, resolveTenantByKey, TenantContext } from "../services/tenant-service.js";

export interface TenantRequest extends AuthenticatedRequest {
  tenant?: TenantContext;
}

const LOCAL_IPS = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);

function extractSlugFromHost(host: string): string | null {
  const hostname = host.split(":")[0];
  const parts = hostname.split(".").filter(Boolean);
  if (parts.length >= 3 && parts[0] !== "www" && !LOCAL_IPS.has(hostname)) {
    return parts[0];
  }
  return null;
}

export async function requireTenant(req: TenantRequest, res: Response, next: NextFunction) {
  let slug: string | null = null;
  const headerSlug = req.headers["x-tenant-slug"] as string | undefined;
  const apiKey = req.headers["x-api-key"] as string | undefined;
  const querySlug = req.query.tenant as string | undefined;
  const host = req.headers["x-forwarded-host"] || req.headers.host;

  if (headerSlug) {
    slug = headerSlug;
  } else if (querySlug) {
    slug = querySlug;
  } else if (host && typeof host === "string") {
    slug = extractSlugFromHost(host);
  }

  if (apiKey) {
    const ctx = await resolveTenantByKey(apiKey);
    if (ctx) {
      req.tenant = ctx;
      return next();
    }
  }

  if (!slug) {
    return res.status(400).json({ error: "Tenant slug required. Provide X-Tenant-Slug header or x-api-key." });
  }

  const ctx = await resolveTenantBySlug(slug);
  if (!ctx) {
    return res.status(404).json({ error: "Tenant not found or inactive" });
  }

  req.tenant = ctx;
  next();
}

export function optionalTenant(req: TenantRequest, _res: Response, next: NextFunction) {
  const headerSlug = req.headers["x-tenant-slug"] as string | undefined;
  const apiKey = req.headers["x-api-key"] as string | undefined;
  const host = req.headers["x-forwarded-host"] || req.headers.host;

  if (!headerSlug && !apiKey && host && typeof host === "string") {
    const slug = extractSlugFromHost(host);
    if (slug) {
      resolveTenantBySlug(slug).then(ctx => {
        if (ctx) req.tenant = ctx;
      }).catch(() => {});
    }
  }

  if (apiKey) {
    resolveTenantByKey(apiKey).then(ctx => {
      if (ctx) req.tenant = ctx;
    }).catch(() => {});
  }

  if (headerSlug) {
    resolveTenantBySlug(headerSlug).then(ctx => {
      if (ctx) req.tenant = ctx;
    }).catch(() => {});
  }

  next();
}
