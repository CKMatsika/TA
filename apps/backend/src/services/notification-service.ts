import prisma from "./database.js";

export async function createNotification(params: {
  userId: string;
  userType: string;
  studentId?: string;
  type: string;
  title: string;
  body: string;
  data?: string;
  channel?: string;
}) {
  return prisma.notification.create({
    data: {
      userId: params.userId,
      userType: params.userType,
      studentId: params.studentId ?? null,
      type: params.type,
      title: params.title,
      body: params.body,
      data: params.data ?? "{}",
      channel: params.channel ?? "in_app",
      sentAt: new Date(),
    },
  });
}

export async function listNotifications(params: {
  userId?: string;
  studentId?: string;
  userType?: string;
  unreadOnly?: boolean;
}) {
  const where: any = {};
  if (params.userId) where.userId = params.userId;
  if (params.studentId) where.studentId = params.studentId;
  if (params.userType) where.userType = params.userType;
  if (params.unreadOnly) where.read = false;

  return prisma.notification.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 50,
  });
}

export async function markRead(notificationId: string) {
  return prisma.notification.update({
    where: { id: notificationId },
    data: { read: true },
  });
}

export async function markAllRead(params: { userId?: string; studentId?: string }) {
  const where: any = { read: false };
  if (params.userId) where.userId = params.userId;
  if (params.studentId) where.studentId = params.studentId;
  return prisma.notification.updateMany({ where, data: { read: true } });
}

export async function getUnreadCount(params: { userId?: string; studentId?: string }) {
  const where: any = { read: false };
  if (params.userId) where.userId = params.userId;
  if (params.studentId) where.studentId = params.studentId;
  return prisma.notification.count({ where });
}
