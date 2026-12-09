import { Types } from "mongoose";

import { ApiError } from "../../../utils/ApiError";
import { Notification } from "../../notifications/notification.model";
import {
  NOTIFICATION_RECIPIENT_TYPES,
  type NotificationRecipientType,
} from "../../notifications/notification.types";

import type { MobileActorType } from "../common/mobile.constants";

const toRecipientType = (
  actorType: MobileActorType,
): NotificationRecipientType => {
  switch (actorType) {
    case "CUSTOMER":
      return NOTIFICATION_RECIPIENT_TYPES.USER;
    case "SELLER":
      return NOTIFICATION_RECIPIENT_TYPES.SELLER;
    case "RIDER":
      return NOTIFICATION_RECIPIENT_TYPES.RIDER;
  }
};

const recipientFilter = (
  actorId: string,
  actorType: MobileActorType,
): Record<string, unknown> => {
  if (!Types.ObjectId.isValid(actorId)) {
    throw ApiError.unauthorized("Invalid authenticated account.");
  }

  const recipientType = toRecipientType(actorType);

  return {
    recipientId: new Types.ObjectId(actorId),
    ...(actorType === "CUSTOMER"
      ? {
          $or: [
            { recipientType: NOTIFICATION_RECIPIENT_TYPES.USER },
            { recipientType: { $exists: false } },
          ],
        }
      : { recipientType }),
  };
};

const activeNotificationFilter = {
  $or: [
    { expiresAt: null },
    { expiresAt: { $gt: new Date() } },
  ],
};

export const listMobileNotifications = async (
  actorId: string,
  actorType: MobileActorType,
  page = 1,
  limit = 20,
) => {
  const normalizedPage = Number.isFinite(page) && page > 0
    ? Math.floor(page)
    : 1;
  const normalizedLimit = Number.isFinite(limit) && limit > 0
    ? Math.min(Math.floor(limit), 100)
    : 20;

  const filter = {
    $and: [
      recipientFilter(actorId, actorType),
      activeNotificationFilter,
    ],
  };

  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter)
      .sort({ createdAt: -1 })
      .skip((normalizedPage - 1) * normalizedLimit)
      .limit(normalizedLimit)
      .lean(),

    Notification.countDocuments(filter),

    Notification.countDocuments({
      ...filter,
      readAt: null,
    }),
  ]);

  const totalPages = Math.ceil(total / normalizedLimit);

  return {
    notifications,
    summary: {
      total,
      unread,
      read: Math.max(total - unread, 0),
    },
    pagination: {
      page: normalizedPage,
      limit: normalizedLimit,
      total,
      totalPages,
      hasNextPage: normalizedPage < totalPages,
      hasPreviousPage: normalizedPage > 1,
    },
  };
};

export const getMobileNotification = async (
  actorId: string,
  actorType: MobileActorType,
  notificationId: string,
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw ApiError.badRequest("Invalid notification ID.");
  }

  const notification = await Notification.findOne({
    _id: new Types.ObjectId(notificationId),
    ...recipientFilter(actorId, actorType),
  }).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

export const markMobileNotificationRead = async (
  actorId: string,
  actorType: MobileActorType,
  notificationId: string,
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw ApiError.badRequest("Invalid notification ID.");
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: new Types.ObjectId(notificationId),
      ...recipientFilter(actorId, actorType),
    },
    {
      $set: { readAt: new Date() },
    },
    { new: true },
  ).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

export const markMobileNotificationUnread = async (
  actorId: string,
  actorType: MobileActorType,
  notificationId: string,
) => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw ApiError.badRequest("Invalid notification ID.");
  }

  const notification = await Notification.findOneAndUpdate(
    {
      _id: new Types.ObjectId(notificationId),
      ...recipientFilter(actorId, actorType),
    },
    {
      $set: { readAt: null },
    },
    { new: true },
  ).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

export const markAllMobileNotificationsRead = async (
  actorId: string,
  actorType: MobileActorType,
) => {
  const result = await Notification.updateMany(
    {
      $and: [
        recipientFilter(actorId, actorType),
        activeNotificationFilter,
      ],
      readAt: null,
    },
    {
      $set: { readAt: new Date() },
    },
  );

  return result.modifiedCount;
};

export const deleteMobileNotification = async (
  actorId: string,
  actorType: MobileActorType,
  notificationId: string,
): Promise<void> => {
  if (!Types.ObjectId.isValid(notificationId)) {
    throw ApiError.badRequest("Invalid notification ID.");
  }

  const result = await Notification.deleteOne({
    _id: new Types.ObjectId(notificationId),
    ...recipientFilter(actorId, actorType),
  });

  if (result.deletedCount === 0) {
    throw ApiError.notFound("Notification not found.");
  }
};
