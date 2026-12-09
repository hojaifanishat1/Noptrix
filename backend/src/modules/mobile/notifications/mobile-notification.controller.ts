import type { Request, Response } from "express";

import { ApiError } from "../../../utils/ApiError";
import {
  getAuthenticatedUserId,
} from "../../../middlewares/auth.middleware";
import {
  getAuthenticatedSellerId,
} from "../../../middlewares/sellerAuth.middleware";
import {
  getAuthenticatedRiderId,
} from "../../../middlewares/riderAuth.middleware";

import {
  deleteMobileNotification,
  getMobileNotification,
  listMobileNotifications,
  markAllMobileNotificationsRead,
  markMobileNotificationRead,
  markMobileNotificationUnread,
} from "./mobile-notification.service";

import type { MobileActorType } from "../common/mobile.constants";

type MobileActorContext = {
  actorId: string;
  actorType: MobileActorType;
};

const getActorContext = (req: Request): MobileActorContext => {
  const actorType = req.baseUrl.includes("/customer/")
    ? "CUSTOMER"
    : req.baseUrl.includes("/seller/")
      ? "SELLER"
      : req.baseUrl.includes("/rider/")
        ? "RIDER"
        : null;

  if (actorType === "CUSTOMER") {
    return {
      actorId: getAuthenticatedUserId(req),
      actorType,
    };
  }

  if (actorType === "SELLER") {
    return {
      actorId: getAuthenticatedSellerId(req),
      actorType,
    };
  }

  if (actorType === "RIDER") {
    return {
      actorId: getAuthenticatedRiderId(req),
      actorType,
    };
  }

  throw ApiError.unauthorized("Invalid mobile actor.");
};

const getNotificationId = (req: Request): string => {
  const value = req.params.notificationId;

  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest("Invalid notification ID.");
  }

  return value;
};

const getPagination = (req: Request) => {
  const page = Number(req.query.page ?? 1);
  const limit = Number(req.query.limit ?? 20);

  return {
    page: Number.isFinite(page) ? page : 1,
    limit: Number.isFinite(limit) ? limit : 20,
  };
};

export const listMobileNotificationsController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);
  const { page, limit } = getPagination(req);

  const result = await listMobileNotifications(
    actor.actorId,
    actor.actorType,
    page,
    limit,
  );

  res.status(200).json({
    success: true,
    message: "Notifications retrieved successfully.",
    data: result.notifications,
    summary: result.summary,
    pagination: result.pagination,
  });
};

export const getMobileNotificationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);

  const notification = await getMobileNotification(
    actor.actorId,
    actor.actorType,
    getNotificationId(req),
  );

  res.status(200).json({
    success: true,
    message: "Notification retrieved successfully.",
    data: notification,
  });
};

export const markMobileNotificationReadController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);

  const notification = await markMobileNotificationRead(
    actor.actorId,
    actor.actorType,
    getNotificationId(req),
  );

  res.status(200).json({
    success: true,
    message: "Notification marked as read.",
    data: notification,
  });
};

export const markMobileNotificationUnreadController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);

  const notification = await markMobileNotificationUnread(
    actor.actorId,
    actor.actorType,
    getNotificationId(req),
  );

  res.status(200).json({
    success: true,
    message: "Notification marked as unread.",
    data: notification,
  });
};

export const markAllMobileNotificationsReadController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);

  const modifiedCount = await markAllMobileNotificationsRead(
    actor.actorId,
    actor.actorType,
  );

  res.status(200).json({
    success: true,
    message: "Notifications marked as read.",
    data: { modifiedCount },
  });
};

export const deleteMobileNotificationController = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const actor = getActorContext(req);

  await deleteMobileNotification(
    actor.actorId,
    actor.actorType,
    getNotificationId(req),
  );

  res.status(200).json({
    success: true,
    message: "Notification deleted successfully.",
  });
};
