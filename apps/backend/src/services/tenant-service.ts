import { prisma } from "./database.js";
import { v4 as uuid } from "uuid";

export interface TenantContext {
  tenantId: string;
  slug: string;
  tenantType: string;
  countryCode: string;
  role: string;
}

export async function resolveTenantBySlug(slug: string): Promise<TenantContext | null> {
  const tenant = await prisma.tenant.findUnique({
    where: { organizationSlug: slug },
    select: {
      id: true,
      organizationSlug: true,
      tenantType: true,
      countryCode: true,
      status: true,
    },
  });
  if (!tenant || tenant.status !== "ACTIVE") return null;
  return {
    tenantId: tenant.id,
    slug: tenant.organizationSlug,
    tenantType: tenant.tenantType,
    countryCode: tenant.countryCode,
    role: "TENANT_ADMIN",
  };
}

export async function resolveTenantByKey(key: string): Promise<TenantContext | null> {
  const keyHash = hashApiKey(key);
  const apiKey = await prisma.partnerApiKey.findFirst({
    where: { keyHash, revokedAt: null },
    include: {
      client: {
        select: {
          tenantId: true,
          isActive: true,
          scopes: true,
        },
      },
    },
  });
  if (!apiKey || !apiKey.client.isActive) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: apiKey.client.tenantId },
    select: {
      id: true,
      organizationSlug: true,
      tenantType: true,
      countryCode: true,
      status: true,
    },
  });
  if (!tenant || tenant.status !== "ACTIVE") return null;

  await prisma.partnerApiKey.update({
    where: { id: apiKey.id },
    data: { lastUsedAt: new Date() },
  });

  return {
    tenantId: tenant.id,
    slug: tenant.organizationSlug,
    tenantType: tenant.tenantType,
    countryCode: tenant.countryCode,
    role: "API_CLIENT",
  };
}

export async function createTenant(data: {
  tenantType: string;
  countryCode: string;
  organizationName: string;
  organizationSlug: string;
  contactEmail?: string;
  contactPhone?: string;
  userLimit?: number;
}): Promise<TenantContext> {
  const tenant = await prisma.tenant.create({
    data: {
      tenantType: data.tenantType as any,
      countryCode: data.countryCode,
      organizationName: data.organizationName,
      organizationSlug: data.organizationSlug,
      contactEmail: data.contactEmail,
      contactPhone: data.contactPhone,
      userLimit: data.userLimit,
    },
  });
  return {
    tenantId: tenant.id,
    slug: tenant.organizationSlug,
    tenantType: tenant.tenantType,
    countryCode: tenant.countryCode,
    role: "TENANT_ADMIN",
  };
}

export async function activateTenant(tenantId: string): Promise<void> {
  await prisma.tenant.update({
    where: { id: tenantId },
    data: { status: "ACTIVE" },
  });
}

export async function suspendTenant(tenantId: string, reason?: string): Promise<void> {
  await prisma.$transaction([
    prisma.tenant.update({
      where: { id: tenantId },
      data: { status: "SUSPENDED" },
    }),
    prisma.tenantAuditLog.create({
      data: {
        tenantId,
        action: "tenant.suspended",
        details: JSON.stringify({ reason }),
        severity: "warning",
      },
    }),
    prisma.partnerApiClient.updateMany({
      where: { tenantId },
      data: { isActive: false },
    }),
  ]);
}

export async function addTenantMember(tenantId: string, userId: string, role: string): Promise<void> {
  await prisma.tenantMembership.upsert({
    where: { tenantId_userId: { tenantId, userId } },
    update: { role, isActive: true },
    create: { tenantId, userId, role },
  });
}

export async function setTenantEntitlement(tenantId: string, feature: string, isEnabled: boolean, quota?: number): Promise<void> {
  await prisma.tenantEntitlement.upsert({
    where: { tenantId_feature: { tenantId, feature } },
    update: { isEnabled, quota },
    create: { tenantId, feature, isEnabled, quota },
  });
}

export async function logTenantAudit(tenantId: string, action: string, details?: Record<string, unknown>, userId?: string, clientId?: string, severity = "info"): Promise<void> {
  await prisma.tenantAuditLog.create({
    data: {
      tenantId,
      action,
      details: details ? JSON.stringify(details) : undefined,
      userId,
      clientId,
      severity,
    },
  });
}

export async function createPartnerApiClient(tenantId: string, name: string, scopes: string[]): Promise<{ clientId: string; apiKey: string }> {
  const client = await prisma.partnerApiClient.create({
    data: { tenantId, name, scopes: JSON.stringify(scopes) },
  });
  const apiKey = generateApiKey();
  const keyHash = hashApiKey(apiKey);
  await prisma.partnerApiKey.create({
    data: {
      clientId: client.id,
      keyPrefix: apiKey.substring(0, 8),
      keyHash,
      keyLastChars: apiKey.slice(-4),
    },
  });
  return { clientId: client.id, apiKey };
}

export async function revokeApiKey(keyId: string, reason?: string): Promise<void> {
  const key = await prisma.partnerApiKey.findUnique({
    where: { id: keyId },
    include: { client: { select: { tenantId: true } } },
  });
  if (!key) throw new Error("API key not found");
  await prisma.$transaction([
    prisma.partnerApiKey.update({
      where: { id: keyId },
      data: { revokedAt: new Date(), revokedReason: reason },
    }),
    prisma.tenantAuditLog.create({
      data: {
        tenantId: key.client.tenantId,
        action: "api_key.revoked",
        details: JSON.stringify({ keyId, reason }),
        severity: "warning",
      },
    }),
  ]);
}

export async function createWebhook(tenantId: string, url: string, events: string[], secret?: string): Promise<any> {
  return prisma.webhookEndpoint.create({
    data: {
      tenantId,
      url,
      secret: secret || generateApiKey(),
      events: JSON.stringify(events),
    },
  });
}

export async function deliverWebhook(endpointId: string, eventType: string, payload: object): Promise<void> {
  const endpoint = await prisma.webhookEndpoint.findUnique({ where: { id: endpointId } });
  if (!endpoint || !endpoint.isActive) return;
  await prisma.webhookDelivery.create({
    data: {
      endpointId,
      eventType,
      eventId: uuid(),
      payload: JSON.stringify(payload),
    },
  });
}

function hashApiKey(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    const char = key.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

function generateApiKey(): string {
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  let key = "ta_";
  for (let i = 0; i < 40; i++) {
    key += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return key;
}
