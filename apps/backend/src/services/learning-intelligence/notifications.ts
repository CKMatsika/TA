import prisma from "../database.js";
import { logger } from "../observability.js";

export async function sendIntelligenceNotification(
  userId: string,
  category: string,
  title: string,
  message: string,
  data?: any
) {
  const preferences = await prisma.notificationPreference.findMany({
    where: { userId, category, isEnabled: true },
  });

  if (preferences.length === 0) {
    logger.debug({ userId, category }, "No enabled notification preferences found, skipping");
    return { sent: false, reason: "no_preferences" };
  }

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 3600000);

  const recentDuplicates = await prisma.notification.count({
    where: {
      userId,
      title,
      body: message,
      sentAt: { gte: oneHourAgo },
    },
  });

  if (recentDuplicates > 0) {
    logger.debug({ userId, category, title }, "Duplicate notification skipped (sent within last hour)");
    return { sent: false, reason: "duplicate" };
  }

  const deliveryResults: Array<{ channel: string; status: string; reportDeliveryId?: string }> = [];

  for (const pref of preferences) {
    if (pref.quietHoursStart && pref.quietHoursEnd) {
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const quietStart = parseTimeToMinutes(pref.quietHoursStart);
      const quietEnd = parseTimeToMinutes(pref.quietHoursEnd);

      if (quietStart <= quietEnd) {
        if (currentMinutes >= quietStart && currentMinutes < quietEnd) {
          logger.debug({ userId, category, channel: pref.channel }, "Skipping — within quiet hours");
          continue;
        }
      } else {
        if (currentMinutes >= quietStart || currentMinutes < quietEnd) {
          logger.debug({ userId, category, channel: pref.channel }, "Skipping — within quiet hours (overnight)");
          continue;
        }
      }
    }

    if (pref.channel === "email") {
      const user = await prisma.teacher.findUnique({ where: { id: userId } });
      const delivery = await prisma.reportDelivery.create({
        data: {
          reportId: `notif-${category}-${Date.now()}`,
          channel: "email",
          status: "SENT",
          recipientEmail: user?.email ?? null,
          sentAt: now,
        },
      });
      deliveryResults.push({ channel: "email", status: "SENT", reportDeliveryId: delivery.id });
    }

    const notification = await prisma.notification.create({
      data: {
        userId,
        userType: category.startsWith("parent") ? "PARENT" : category.startsWith("admin") ? "ADMIN" : "STUDENT",
        type: category,
        title,
        body: message,
        data: data ? JSON.stringify(data) : "{}",
        channel: pref.channel,
        sentAt: now,
      },
    });

    deliveryResults.push({ channel: pref.channel, status: "SENT" });
  }

  logger.info({ userId, category, title, channels: deliveryResults.map((d) => d.channel) }, "Intelligence notification sent");
  return { sent: true, deliveries: deliveryResults };
}

function parseTimeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + (m ?? 0);
}

export async function getNotificationPreferences(userId: string) {
  return prisma.notificationPreference.findMany({ where: { userId } });
}

export async function updateNotificationPreference(
  userId: string,
  category: string,
  channel: string,
  updates: { isEnabled?: boolean; quietHoursStart?: string; quietHoursEnd?: string }
) {
  return prisma.notificationPreference.upsert({
    where: { userId_category_channel: { userId, category, channel } },
    update: {
      ...(updates.isEnabled !== undefined ? { isEnabled: updates.isEnabled } : {}),
      ...(updates.quietHoursStart !== undefined ? { quietHoursStart: updates.quietHoursStart } : {}),
      ...(updates.quietHoursEnd !== undefined ? { quietHoursEnd: updates.quietHoursEnd } : {}),
    },
    create: {
      userId,
      category,
      channel,
      isEnabled: updates.isEnabled ?? true,
      quietHoursStart: updates.quietHoursStart,
      quietHoursEnd: updates.quietHoursEnd,
    },
  });
}

export async function getNotifications(userId: string) {
  return prisma.notification.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function markNotificationRead(id: string) {
  return prisma.notification.update({
    where: { id },
    data: { read: true },
  });
}
