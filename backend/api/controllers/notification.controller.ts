import type { Request, Response } from "express";
import { z } from "zod";
import type { AuthPayload } from "../middleware/middleware";
import {
  getNotifications,
  markNotificationAsRead,
  markAllNotificationsAsRead,
} from "../services/notification.service";
import { getNotificationsQuerySchema } from "../validators/notification.validator";

export const getMyNotifications = async (req: Request, res: Response) => {
  try {
    const auth = res.locals.auth as AuthPayload;

    const validation = getNotificationsQuerySchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: validation.error.issues[0].message,
      });
    }

    const result = await getNotifications(
      auth.organizationId,
      auth.userId,
      validation.data,
    );

    return res.status(200).json({
      success: true,
      message: "Notifications fetched successfully",
      data: result,
    });
  } catch (error) {
    console.error("Get notifications error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch notifications",
    });
  }
};

export const markAsRead = async (req: Request, res: Response) => {
  try {
    const auth = res.locals.auth as AuthPayload;
    const validation = z.string().uuid().safeParse(req.params.notificationId);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await markNotificationAsRead(
      validation.data,
      auth.organizationId,
      auth.userId,
    );

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      data: notification,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "NOTIFICATION_NOT_FOUND") {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    console.error("Mark notification as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notification",
    });
  }
};

export const markAllAsRead = async (_req: Request, res: Response) => {
  try {
    const auth = res.locals.auth as AuthPayload;

    const result = await markAllNotificationsAsRead(
      auth.organizationId,
      auth.userId,
    );

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      data: result,
    });
  } catch (error) {
    console.error("Mark all notifications as read error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update notifications",
    });
  }
};