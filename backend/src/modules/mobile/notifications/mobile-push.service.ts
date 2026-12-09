import { Types } from "mongoose";

import { MobileDevice } from "../devices/mobile-device.model";
import {
  MOBILE_ACTOR_TYPES,
  MOBILE_NOTIFICATION_PERMISSIONS,
} from "../common/mobile.constants";

import {
  NOTIFICATION_DELIVERY_STATUSES,
  NOTIFICATION_RECIPIENT_TYPES,
  type INotification,
  type NotificationDeliveryStatus,
} from "../../notifications/notification.types";
import { sendMulticastPush } from "../../../services/push.service";
import { logger } from "../../../utils/logger";

const MULTICAST_LIMIT = 500;

const getMobileActorType = (
  recipientType: INotification["recipientType"],
) => {
  switch (recipientType ?? NOTIFICATION_RECIPIENT_TYPES.USER) {
    case NOTIFICATION_RECIPIENT_TYPES.USER:
      return MOBILE_ACTOR_TYPES.CUSTOMER;

    case NOTIFICATION_RECIPIENT_TYPES.SELLER:
      return MOBILE_ACTOR_TYPES.SELLER;

    case NOTIFICATION_RECIPIENT_TYPES.RIDER:
      return MOBILE_ACTOR_TYPES.RIDER;

    default:
      return null;
  }
};

const getPushData = (notification: INotification): Record<string, string> => {
  const data: Record<string, string> = {
    notificationId: notification._id.toString(),
    type: notification.type,
    recipientType:
      notification.recipientType ?? NOTIFICATION_RECIPIENT_TYPES.USER,
  };

  if (notification.entityType) {
    data.entityType = notification.entityType;
  }

  if (notification.entityId) {
    data.entityId = notification.entityId;
  }

  const targetUrl =
    notification.targetUrl ??
    (typeof notification.metadata?.targetUrl === "string"
      ? notification.metadata.targetUrl
      : typeof notification.metadata?.actionUrl === "string"
        ? notification.metadata.actionUrl
        : undefined);

  if (targetUrl) {
    data.targetUrl = targetUrl;
  }

  return data;
};

const updateInvalidTokens = async (tokens: string[]): Promise<void> => {
  if (tokens.length === 0) return;

  await MobileDevice.updateMany(
    {
      token: { $in: tokens },
      active: true,
    },
    {
      $set: {
        active: false,
        deactivatedAt: new Date(),
      },
    },
  );
};

/**
 * Sends a persisted notification to registered mobile devices.
 *
 * This function is intentionally called only for notifications
 * explicitly marked with metadata.mobilePushDelivery === true.
 *
 * Browser Push and legacy notification providers remain separate.
 */
export const sendMobilePushNotification = async (
  notification: INotification,
): Promise<NotificationDeliveryStatus> => {
  if (!notification?._id || !Types.ObjectId.isValid(notification._id)) {
    throw new Error("A valid notification is required for mobile push.");
  }

  const actorType = getMobileActorType(notification.recipientType);

  if (!actorType) {
    return NOTIFICATION_DELIVERY_STATUSES.SKIPPED;
  }

  const devices = await MobileDevice.find({
    actorId: notification.recipientId,
    actorType,
    active: true,
    notificationPermission: MOBILE_NOTIFICATION_PERMISSIONS.GRANTED,
  })
    .select({ _id: 1, token: 1 })
    .lean();

  if (devices.length === 0) {
    return NOTIFICATION_DELIVERY_STATUSES.SKIPPED;
  }

  const tokens = [...new Set(devices.map((device) => device.token))];
  const invalidTokens: string[] = [];

  let successCount = 0;
  let failureCount = 0;

  for (let index = 0; index < tokens.length; index += MULTICAST_LIMIT) {
    const chunk = tokens.slice(index, index + MULTICAST_LIMIT);

    const result = await sendMulticastPush({
      tokens: chunk,
      notification: {
        title: notification.title,
        body: notification.message,
      },
      data: getPushData(notification),
    });

    successCount += result.successCount;
    failureCount += result.failureCount;

    for (const response of result.responses) {
      if (!response.success && response.invalidToken) {
        invalidTokens.push(response.token);
      }
    }
  }

  await updateInvalidTokens(invalidTokens);

  const status =
    successCount > 0
      ? NOTIFICATION_DELIVERY_STATUSES.SENT
      : NOTIFICATION_DELIVERY_STATUSES.FAILED;

  if (status === NOTIFICATION_DELIVERY_STATUSES.FAILED) {
    logger.warn(
      {
        notificationId: notification._id.toString(),
        failureCount,
      },
      "Firebase mobile push delivery failed for all registered devices.",
    );
  }

  logger.info(
    {
      notificationId: notification._id.toString(),
      recipientType: notification.recipientType ?? NOTIFICATION_RECIPIENT_TYPES.USER,
      deviceCount: tokens.length,
      successCount,
      failureCount,
      invalidTokenCount: invalidTokens.length,
    },
    "Mobile FCM notification delivery completed.",
  );

  return status;
};
