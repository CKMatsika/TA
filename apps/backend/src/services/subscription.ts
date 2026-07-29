import prisma from "./database.js";
import { logger } from "./observability.js";

export type SubscriptionPlanTier = "FREE" | "PREMIUM" | "FAMILY" | "ENTERPRISE";
export type SubscriptionStatus = "ACTIVE" | "INACTIVE" | "PAST_DUE" | "CANCELED" | "EXPIRED" | "TRIALING";

export interface ActiveSubscription {
  id: string;
  householdId: string;
  planTier: SubscriptionPlanTier;
  status: SubscriptionStatus;
  currentPeriodEnd: Date;
  cancelAtPeriodEnd: boolean;
  features: string[];
}

export async function getHouseholdSubscription(householdId: string): Promise<ActiveSubscription | null> {
  const sub = await prisma.subscription.findFirst({
    where: {
      householdId,
      status: { in: ["ACTIVE", "TRIALING"] },
      currentPeriodEnd: { gt: new Date() },
    },
    include: { plan: true },
    orderBy: { createdAt: "desc" },
  });

  if (!sub) return null;

  let features: string[] = [];
  try { features = JSON.parse(sub.plan.features); } catch { features = []; }

  return {
    id: sub.id,
    householdId: sub.householdId,
    planTier: sub.plan.tier as SubscriptionPlanTier,
    status: sub.status as SubscriptionStatus,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    features,
  };
}

export async function hasFeature(householdId: string, feature: string): Promise<boolean> {
  const sub = await getHouseholdSubscription(householdId);
  if (!sub) return false;
  if (sub.planTier === "ENTERPRISE") return true;
  return sub.features.includes(feature);
}

export async function getFeatureLimit(householdId: string, feature: string): Promise<number> {
  const sub = await getHouseholdSubscription(householdId);
  if (!sub) return 0;

  const limit = await prisma.usageLimit.findFirst({
    where: { plan: { tier: sub.planTier }, feature },
  });

  return limit?.hardLimit ?? 0;
}

export async function createSubscription(data: {
  householdId: string;
  planId: string;
  status?: SubscriptionStatus;
  trialDays?: number;
  provider?: "STRIPE" | "PAYPAL";
  providerSubscriptionId?: string;
  providerCustomerId?: string;
}): Promise<ActiveSubscription> {
  const plan = await prisma.subscriptionPlan.findUniqueOrThrow({ where: { id: data.planId } });

  const now = new Date();
  const periodEnd = new Date(now);
  periodEnd.setDate(periodEnd.getDate() + (data.trialDays ?? (plan.trialDays || 30)));

  const sub = await prisma.subscription.create({
    data: {
      householdId: data.householdId,
      planId: data.planId,
      status: (data.status ?? "TRIALING") as any,
      currentPeriodStart: now,
      currentPeriodEnd: periodEnd,
      trialEndsAt: data.trialDays || plan.trialDays ? periodEnd : undefined,
      provider: data.provider as any,
      providerSubscriptionId: data.providerSubscriptionId,
      providerCustomerId: data.providerCustomerId,
    },
    include: { plan: true },
  });

  let features: string[] = [];
  try { features = JSON.parse(sub.plan.features); } catch { features = []; }

  logger.info({ householdId: data.householdId, planId: data.planId, status: sub.status }, "subscription created");

  return {
    id: sub.id,
    householdId: sub.householdId,
    planTier: sub.plan.tier as SubscriptionPlanTier,
    status: sub.status as SubscriptionStatus,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    features,
  };
}

export async function cancelSubscription(subscriptionId: string, immediate: boolean = false): Promise<void> {
  if (immediate) {
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { status: "CANCELED", canceledAt: new Date() },
    });
  } else {
    await prisma.subscription.update({
      where: { id: subscriptionId },
      data: { cancelAtPeriodEnd: true, canceledAt: new Date() },
    });
  }
  logger.info({ subscriptionId, immediate }, "subscription canceled");
}

export async function changePlan(subscriptionId: string, newPlanId: string): Promise<ActiveSubscription> {
  const sub = await prisma.subscription.update({
    where: { id: subscriptionId },
    data: { planId: newPlanId },
    include: { plan: true },
  });

  let features: string[] = [];
  try { features = JSON.parse(sub.plan.features); } catch { features = []; }

  logger.info({ subscriptionId, newPlanId }, "subscription plan changed");

  return {
    id: sub.id,
    householdId: sub.householdId,
    planTier: sub.plan.tier as SubscriptionPlanTier,
    status: sub.status as SubscriptionStatus,
    currentPeriodEnd: sub.currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
    features,
  };
}

export async function seedDefaultPlans(): Promise<void> {
  const existing = await prisma.subscriptionPlan.count();
  if (existing > 0) {
    logger.info("subscription plans already seeded, skipping");
    return;
  }

  const plans = [
    {
      tier: "FREE" as const,
      name: "Free",
      description: "Basic access for individual learners",
      priceCents: 0,
      sortOrder: 0,
      trialDays: 0,
      features: JSON.stringify(["basic_ai", "basic_storage", "single_student"]),
    },
    {
      tier: "PREMIUM" as const,
      name: "Premium",
      description: "Full AI tutoring and unlimited resources",
      priceCents: 1499,
      sortOrder: 1,
      trialDays: 14,
      features: JSON.stringify(["advanced_ai", "unlimited_storage", "up_to_3_students", "writing_assistant", "flashcards", "quizzes", "analytics"]),
    },
    {
      tier: "FAMILY" as const,
      name: "Family",
      description: "Everything in Premium for up to 6 children",
      priceCents: 2499,
      sortOrder: 2,
      trialDays: 14,
      features: JSON.stringify(["advanced_ai", "unlimited_storage", "up_to_6_students", "writing_assistant", "flashcards", "quizzes", "analytics", "parent_dashboard", "competitions"]),
    },
    {
      tier: "ENTERPRISE" as const,
      name: "Enterprise",
      description: "Custom solutions for schools and organizations",
      priceCents: 0,
      sortOrder: 3,
      trialDays: 30,
      features: JSON.stringify(["all_features", "dedicated_support", "custom_integration", "white_label"]),
    },
  ];

  for (const plan of plans) {
    await prisma.subscriptionPlan.create({ data: plan });
  }

  logger.info({ count: plans.length }, "default subscription plans seeded");
}
