import type { NotificationType } from "@prisma/client";
import prisma from "../config/prisma";
import { emitToUser } from "../realtime/socket";
import type { GetNotificationsQuery } from "../validators/notification.validator";

interface CreateNotificationInput {
  organizationId: string;
  userId: string;
  ticketId?: string | null;
  type: NotificationType;
  title: string;
  message: string;
}

// Create and deliver notification to one user
export const createNotification = async (
  data: CreateNotificationInput,
) => {
  // Verify recipient belongs to this organization and is active
  const user = await prisma.user.findFirst({
    where: {
      id: data.userId,
      organizationId: data.organizationId,
      isActive: true,
    },
    select: {
      id: true,
    },
  });

  if (!user) {
    return null;
  }

  // Save notification first
  const notification = await prisma.notification.create({
    data: {
      organizationId: data.organizationId,
      userId: data.userId,
      ticketId: data.ticketId ?? null,
      type: data.type,
      title: data.title,
      message: data.message,
    },
  });

  // Deliver to connected user; persistence should not depend on socket availability
  try {
    emitToUser(data.userId, "notification:new", notification);
  } catch (error) {
    console.error("Notification socket delivery failed:", error);
  }

  return notification;
};

// Create notifications for multiple users
export const createNotifications = async (
  userIds: string[],
  data: Omit<CreateNotificationInput, "userId">,
  excludeUserId?: string,
) => {
  const uniqueUserIds = [...new Set(userIds)].filter(
    (userId) => userId !== excludeUserId,
  );

  return Promise.all(
    uniqueUserIds.map((userId) =>
      createNotification({
        ...data,
        userId,
      }),
    ),
  );
};

export const getNotifications = async (
  organizationId: string,
  userId: string,
  query: GetNotificationsQuery,
) => {
  const { page, limit, unread } = query;

  const where = {
    organizationId,
    userId,
    ...(unread === "true" ? { isRead: false } : {}),
    ...(unread === "false" ? { isRead: true } : {}),
  };

  const [notifications, total, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.notification.count({ where }),
    prisma.notification.count({
      where: { organizationId, userId, isRead: false },
    }),
  ]);

  return {
    notifications,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
    unreadCount,
  };
};

export const markNotificationAsRead = async (
  notificationId: string,
  organizationId: string,
  userId: string,
) => {
  const result = await prisma.notification.updateMany({
    where: {
      id: notificationId,
      organizationId,
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  if (result.count === 0) {
    const existing = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        organizationId,
        userId,
      },
      select: { id: true, isRead: true },
    });

    if (!existing) {
      throw new Error("NOTIFICATION_NOT_FOUND");
    }

    return existing;
  }

  return prisma.notification.findFirst({
    where: {
      id: notificationId,
      organizationId,
      userId,
    },
  });
};

export const markAllNotificationsAsRead = async (
  organizationId: string,
  userId: string,
) => {
  const result = await prisma.notification.updateMany({
    where: {
      organizationId,
      userId,
      isRead: false,
    },
    data: {
      isRead: true,
      readAt: new Date(),
    },
  });

  return {
    updatedCount: result.count,
  };
};