import { Types } from "mongoose";

import { ApiError } from "../../utils/ApiError";

import { Notification, type NotificationDocument } from "./notification.model";
import { NotificationPushSubscription } from "./notification-push-subscription.model";
import { getBrowserPushConfiguration } from "./notification-push.service";
import { publishNotificationCreated } from "./notification.socket";
import { logger } from "../../utils/logger";
import {
  User,
  USER_STATUSES,
  type IUserNotificationPreferences,
} from "../users/user.model";
import { Seller } from "../sellers/seller.model";
import { SELLER_STATUSES } from "../sellers/seller.types";
import { Rider } from "../riders/rider.model";
import { RIDER_STATUSES } from "../riders/rider.types";

import {
  NOTIFICATION_CHANNELS,
  NOTIFICATION_DELIVERY_STATUSES,
  NOTIFICATION_PRIORITIES,
  NOTIFICATION_RECIPIENT_TYPES,
  NOTIFICATION_STATUSES,
  NOTIFICATION_TYPES,
  type CreateNotificationInput,
  type INotification,
  type NotificationChannel,
  type NotificationDelivery,
  type NotificationDeliveryStatus,
  type NotificationMetadata,
  type NotificationPriority,
  type NotificationType,
} from "./notification.types";

/*
|--------------------------------------------------------------------------
| Types
|--------------------------------------------------------------------------
*/

export interface NotificationListQuery {
  readonly page?: number;
  readonly limit?: number;
  readonly unreadOnly?: boolean;
  readonly type?: NotificationType;
  readonly category?: string;
  readonly search?: string;
  readonly sort?: "newest" | "oldest";
  readonly from?: Date;
  readonly to?: Date;
}

export interface NotificationListResult {
  readonly notifications: INotification[];
  readonly pagination: {
    readonly page: number;
    readonly limit: number;
    readonly total: number;
    readonly totalPages: number;
    readonly hasNextPage: boolean;
    readonly hasPreviousPage: boolean;
  };
}

export interface NotificationSummary {
  readonly total: number;
  readonly unread: number;
  readonly read: number;
}

export interface UpdateDeliveryInput {
  readonly notificationId: string;
  readonly channel: NotificationChannel;
  readonly status: NotificationDeliveryStatus;
  readonly provider?: string;
  readonly providerMessageId?: string;
  readonly errorCode?: string;
  readonly errorMessage?: string;
}

/*
|--------------------------------------------------------------------------
| Constants
|--------------------------------------------------------------------------
*/

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

/*
|--------------------------------------------------------------------------
| Validation
|--------------------------------------------------------------------------
*/

const assertObjectId = (value: string, fieldName: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest(`Invalid ${fieldName}.`);
  }

  return new Types.ObjectId(value);
};

const normalizePagination = (page?: number, limit?: number) => {
  const normalizedPage =
    Number.isFinite(page) && page! > 0 ? Math.floor(page!) : DEFAULT_PAGE;

  const normalizedLimit =
    Number.isFinite(limit) && limit! > 0
      ? Math.min(Math.floor(limit!), MAX_LIMIT)
      : DEFAULT_LIMIT;

  return {
    page: normalizedPage,
    limit: normalizedLimit,
  };
};

/*
|--------------------------------------------------------------------------
| Default Channels
|--------------------------------------------------------------------------
*/

const normalizeChannels = (
  channels?: readonly NotificationChannel[],
): NotificationChannel[] => {
  const values =
    channels && channels.length > 0
      ? [...channels]
      : [NOTIFICATION_CHANNELS.IN_APP];

  return [...new Set(values)];
};

/*
|--------------------------------------------------------------------------
| Delivery Records
|--------------------------------------------------------------------------
*/

const buildDeliveryRecords = (
  channels: readonly NotificationChannel[],
  inAppEnabled: boolean,
): NotificationDelivery[] => {
  return channels.map((channel) => ({
    channel,

    status:
      channel === NOTIFICATION_CHANNELS.IN_APP && !inAppEnabled
        ? NOTIFICATION_DELIVERY_STATUSES.SKIPPED
        : NOTIFICATION_DELIVERY_STATUSES.PENDING,

    attempts: 0,
  }));
};

/*
|--------------------------------------------------------------------------
| Notification Creation
|--------------------------------------------------------------------------
*/

export const createNotification = async (
  input: CreateNotificationInput,
): Promise<INotification> => {
  if (!input) {
    throw ApiError.badRequest("Notification input is required.");
  }

  const recipientId =
    typeof input.recipientId === "string"
      ? assertObjectId(input.recipientId, "recipientId")
      : input.recipientId;

  if (!recipientId || !Types.ObjectId.isValid(recipientId)) {
    throw ApiError.badRequest("Invalid notification recipient.");
  }

  const title = input.title?.trim();

  const message = input.message?.trim();

  if (!title) {
    throw ApiError.badRequest("Notification title is required.");
  }

  if (!message) {
    throw ApiError.badRequest("Notification message is required.");
  }

  const recipientType =
    input.recipientType ?? NOTIFICATION_RECIPIENT_TYPES.USER;
  const isUserRecipient =
    recipientType === NOTIFICATION_RECIPIENT_TYPES.USER;

  const user = isUserRecipient
    ? await User.findOne({
        _id: recipientId,
        status: USER_STATUSES.ACTIVE,
      })
        .select("notificationPreferences")
        .lean()
    : null;

  const preferences = user?.notificationPreferences;

  if (recipientType === NOTIFICATION_RECIPIENT_TYPES.SELLER) {
    const activeSeller = await Seller.exists({
      _id: recipientId,
      status: "ACTIVE",
    });

    if (!activeSeller) {
      throw ApiError.notFound("Active seller recipient not found.");
    }
  }

  if (recipientType === NOTIFICATION_RECIPIENT_TYPES.RIDER) {
    const activeRider = await Rider.exists({
      _id: recipientId,
      status: "ACTIVE",
    });

    if (!activeRider) {
      throw ApiError.notFound("Active rider recipient not found.");
    }
  }

  const notificationCategory = getNotificationCategory(input.type);
  const categoryEnabled =
    !preferences || preferences[notificationCategory] !== false;
  const inAppEnabled = preferences?.inApp !== false && categoryEnabled;
  const browserPushConfiguration = getBrowserPushConfiguration();
  const isImportant =
    input.priority === NOTIFICATION_PRIORITIES.HIGH ||
    input.priority === NOTIFICATION_PRIORITIES.CRITICAL ||
    isImportantNotificationType(input.type);
  const hasPushSubscription =
    isUserRecipient &&
    preferences?.browserPush === true &&
    isImportant &&
    categoryEnabled &&
    browserPushConfiguration.configured &&
    (await NotificationPushSubscription.exists({ userId: recipientId }));

  const channels = normalizeChannels(input.channels);
  const explicitPushChannel = input.channels?.includes(
    NOTIFICATION_CHANNELS.PUSH,
  );
  const mobilePushDelivery = input.metadata?.mobilePushDelivery === true;

  if (mobilePushDelivery && !channels.includes(NOTIFICATION_CHANNELS.PUSH)) {
    channels.push(NOTIFICATION_CHANNELS.PUSH);
  }

  if (hasPushSubscription && !channels.includes(NOTIFICATION_CHANNELS.PUSH)) {
    channels.push(NOTIFICATION_CHANNELS.PUSH);
  }
  const browserPushDelivery = hasPushSubscription && !explicitPushChannel;

  /*
        |--------------------------------------------------------------------------
        | Idempotency
        |--------------------------------------------------------------------------
        |
        | For event-driven notifications we use
        | applicationId / orderId / paymentId
        | together with type + status where available.
        |
        | This prevents accidental duplicate notifications.
        |--------------------------------------------------------------------------
        */

  const metadata = input.metadata;

  const recipientTypeFilter =
    recipientType === NOTIFICATION_RECIPIENT_TYPES.USER
      ? {
          $or: [
            { recipientType: NOTIFICATION_RECIPIENT_TYPES.USER },
            { recipientType: { $exists: false } },
          ],
        }
      : { recipientType };

  const eventKey = buildEventKey(recipientId.toString(), input.type, metadata);

  if (eventKey) {
    const existing = await Notification.findOne({
      recipientId,
      type: input.type,
      ...recipientTypeFilter,
      "metadata.eventKey": eventKey,
    }).lean();

    if (existing) {
      return existing as INotification;
    }
  }

  let notification: NotificationDocument;
  try {
    notification = await Notification.create({
      recipientId,

      recipientType,

      type: input.type,

      priority: input.priority ?? NOTIFICATION_PRIORITIES.NORMAL,

      title,

      message,

      ...(input.actorId
        ? {
            actorId:
              typeof input.actorId === "string"
                ? assertObjectId(input.actorId, "actorId")
                : input.actorId,
          }
        : {}),
      ...(input.entityType ? { entityType: input.entityType } : {}),
      ...(input.entityId ? { entityId: input.entityId } : {}),
      ...(input.targetUrl ? { targetUrl: input.targetUrl } : {}),

      channels,

      status: calculateNotificationStatus(
        buildDeliveryRecords(channels, inAppEnabled),
      ),

      deliveries: buildDeliveryRecords(channels, inAppEnabled),

      metadata:
        eventKey || browserPushDelivery || mobilePushDelivery
          ? {
              ...(metadata ?? {}),
              ...(eventKey ? { eventKey } : {}),
              ...(browserPushDelivery ? { browserPushDelivery: true } : {}),
              ...(mobilePushDelivery ? { mobilePushDelivery: true } : {}),
            }
          : metadata,

      expiresAt: input.expiresAt ?? undefined,
    });
  } catch (error) {
    if (
      eventKey &&
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      const existing = await Notification.findOne({
        recipientId,
        type: input.type,
        ...recipientTypeFilter,
        "metadata.eventKey": eventKey,
      }).lean();
      if (existing) return existing as INotification;
    }
    throw error;
  }

  const persisted = notification.toObject();

  try {
    if (inAppEnabled) {
      await publishNotificationCreated(persisted);
    }
  } catch (error) {
    // Persistence remains successful; the authenticated client recovers via
    // the notification list after reconnecting.
    logger.error(
      { error, notificationId: notification._id.toString() },
      "Unable to publish persisted notification.",
    );
  }

  return persisted;
};

const getNotificationCategory = (
  type: NotificationType,
): Exclude<
  keyof IUserNotificationPreferences,
  "inApp" | "browserPush" | "sound"
> => {
  if (
    type === NOTIFICATION_TYPES.ORDER_CREATED ||
    type === NOTIFICATION_TYPES.ORDER_STATUS ||
    type === NOTIFICATION_TYPES.ORDER_CANCELLED ||
    type === NOTIFICATION_TYPES.DELIVERY_STATUS ||
    type === NOTIFICATION_TYPES.RETURN_REQUESTED
  ) {
    return "orderAlerts";
  }
  if (
    type === NOTIFICATION_TYPES.PRODUCT_SUBMITTED ||
    type === NOTIFICATION_TYPES.PRODUCT_APPROVED ||
    type === NOTIFICATION_TYPES.PRODUCT_REJECTED
  ) {
    return "productAlerts";
  }
  if (
    type === NOTIFICATION_TYPES.SELLER_MESSAGE ||
    type === NOTIFICATION_TYPES.RIDER_MESSAGE ||
    type === NOTIFICATION_TYPES.ADMIN_MESSAGE ||
    type === NOTIFICATION_TYPES.SUPPORT_MESSAGE
  ) {
    return "messageAlerts";
  }
  if (
    type === NOTIFICATION_TYPES.PAYMENT_STATUS ||
    type === NOTIFICATION_TYPES.PAYMENT_SUCCESS ||
    type === NOTIFICATION_TYPES.PAYMENT_FAILED ||
    type === NOTIFICATION_TYPES.SELLER_PAYOUT ||
    type === NOTIFICATION_TYPES.RIDER_PAYOUT ||
    type === NOTIFICATION_TYPES.REFUND_REQUESTED
  ) {
    return "paymentAlerts";
  }
  if (type === NOTIFICATION_TYPES.LOW_STOCK) return "inventoryAlerts";
  return "systemAlerts";
};

const isImportantNotificationType = (type: NotificationType): boolean =>
  ([
    NOTIFICATION_TYPES.ORDER_CREATED,
    NOTIFICATION_TYPES.ORDER_CANCELLED,
    NOTIFICATION_TYPES.RETURN_REQUESTED,
    NOTIFICATION_TYPES.REFUND_REQUESTED,
    NOTIFICATION_TYPES.PAYMENT_SUCCESS,
    NOTIFICATION_TYPES.PAYMENT_FAILED,
    NOTIFICATION_TYPES.SELLER_PAYOUT,
    NOTIFICATION_TYPES.RIDER_PAYOUT,
    NOTIFICATION_TYPES.LOW_STOCK,
    NOTIFICATION_TYPES.SYSTEM,
  ] as NotificationType[]).includes(type);

/*
|--------------------------------------------------------------------------
| Event Key
|--------------------------------------------------------------------------
*/

const buildEventKey = (
  recipientId: string,
  type: NotificationType,
  metadata?: NotificationMetadata,
): string | undefined => {
  if (!metadata) {
    return undefined;
  }

  const entityId =
    metadata.automationEventId ??
    metadata.entityId ??
    metadata.applicationId ??
    metadata.orderId ??
    metadata.paymentId ??
    metadata.deliveryId;

  if (!entityId) {
    return undefined;
  }

  const eventStatus = metadata.status ?? "default";

  const previousStatus = metadata.previousStatus ?? "none";

  return [recipientId, type, entityId, previousStatus, eventStatus].join(":");
};

/*
|--------------------------------------------------------------------------
| Get Notification
|--------------------------------------------------------------------------
*/

export const getNotificationById = async (
  notificationId: string,
): Promise<INotification> => {
  const _id = assertObjectId(notificationId, "notificationId");

  const notification = await Notification.findById(_id).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

/*
|--------------------------------------------------------------------------
| Get User Notification
|--------------------------------------------------------------------------
*/

export const getUserNotification = async (
  userId: string,
  notificationId: string,
): Promise<INotification> => {
  const recipientId = assertObjectId(userId, "userId");

  const _id = assertObjectId(notificationId, "notificationId");

  const notification = await Notification.findOne({
    _id,
    recipientId,
  }).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

/*
|--------------------------------------------------------------------------
| List User Notifications
|--------------------------------------------------------------------------
*/

export const listUserNotifications = async (
  userId: string,
  query: NotificationListQuery = {},
): Promise<NotificationListResult> => {
  const recipientId = assertObjectId(userId, "userId");

  const { page, limit } = normalizePagination(query.page, query.limit);

  const filter: Record<string, unknown> = {
    recipientId,
  };

  if (query.unreadOnly) {
    filter.readAt = null;
  }

  if (query.type) {
    filter.type = query.type;
  }

  const clauses: Record<string, unknown>[] = [
    {
      $or: [{ expiresAt: null }, { expiresAt: { $gt: new Date() } }],
    },
  ];

  const categoryTypes = getNotificationTypesForCategory(query.category);
  if (categoryTypes) {
    clauses.push({ type: { $in: categoryTypes } });
  }

  if (query.search?.trim()) {
    const escapedSearch = query.search
      .trim()
      .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const searchRegex = new RegExp(escapedSearch, "i");
    clauses.push({
      $or: [
        { title: searchRegex },
        { message: searchRegex },
        { entityId: searchRegex },
      ],
    });
  }

  if (query.from || query.to) {
    clauses.push({
      createdAt: {
        ...(query.from ? { $gte: query.from } : {}),
        ...(query.to ? { $lte: query.to } : {}),
      },
    });
  }

  filter.$and = clauses;

  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    Notification.find(filter)
      .sort({
        createdAt: query.sort === "oldest" ? 1 : -1,
      })
      .skip(skip)
      .limit(limit)
      .lean(),

    Notification.countDocuments(filter),
  ]);

  const totalPages = Math.ceil(total / limit);

  return {
    notifications,

    pagination: {
      page,
      limit,
      total,
      totalPages,

      hasNextPage: page < totalPages,

      hasPreviousPage: page > 1,
    },
  };
};

const getNotificationTypesForCategory = (
  category?: string,
): NotificationType[] | undefined => {
  const categories: Record<string, NotificationType[]> = {
    orders: [
      NOTIFICATION_TYPES.ORDER_CREATED,
      NOTIFICATION_TYPES.ORDER_STATUS,
      NOTIFICATION_TYPES.ORDER_CANCELLED,
      NOTIFICATION_TYPES.DELIVERY_STATUS,
      NOTIFICATION_TYPES.RETURN_REQUESTED,
    ],
    products: [
      NOTIFICATION_TYPES.PRODUCT_SUBMITTED,
      NOTIFICATION_TYPES.PRODUCT_APPROVED,
      NOTIFICATION_TYPES.PRODUCT_REJECTED,
    ],
    messages: [
      NOTIFICATION_TYPES.SELLER_MESSAGE,
      NOTIFICATION_TYPES.RIDER_MESSAGE,
      NOTIFICATION_TYPES.ADMIN_MESSAGE,
      NOTIFICATION_TYPES.SUPPORT_MESSAGE,
    ],
    payments: [
      NOTIFICATION_TYPES.PAYMENT_STATUS,
      NOTIFICATION_TYPES.PAYMENT_SUCCESS,
      NOTIFICATION_TYPES.PAYMENT_FAILED,
      NOTIFICATION_TYPES.SELLER_PAYOUT,
      NOTIFICATION_TYPES.RIDER_PAYOUT,
      NOTIFICATION_TYPES.REFUND_REQUESTED,
    ],
    inventory: [NOTIFICATION_TYPES.LOW_STOCK],
    system: [NOTIFICATION_TYPES.SYSTEM],
  };

  return category ? categories[category] : undefined;
};

/*
|--------------------------------------------------------------------------
| Notification Summary
|--------------------------------------------------------------------------
*/

export const getUserNotificationSummary = async (
  userId: string,
): Promise<NotificationSummary> => {
  const recipientId = assertObjectId(userId, "userId");

  const activeFilter = {
    recipientId,

    $or: [
      {
        expiresAt: null,
      },
      {
        expiresAt: {
          $gt: new Date(),
        },
      },
    ],
  };

  const [total, unread] = await Promise.all([
    Notification.countDocuments(activeFilter),

    Notification.countDocuments({
      ...activeFilter,

      readAt: null,
    }),
  ]);

  return {
    total,

    unread,

    read: Math.max(total - unread, 0),
  };
};

/*
|--------------------------------------------------------------------------
| Mark One Notification As Read
|--------------------------------------------------------------------------
*/

export const markNotificationAsRead = async (
  userId: string,
  notificationId: string,
): Promise<INotification> => {
  const recipientId = assertObjectId(userId, "userId");

  const _id = assertObjectId(notificationId, "notificationId");

  const notification = await Notification.findOneAndUpdate(
    {
      _id,
      recipientId,
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
    {
      new: true,
    },
  ).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

/*
|--------------------------------------------------------------------------
| Mark One Notification As Unread
|--------------------------------------------------------------------------
*/

export const markNotificationAsUnread = async (
  userId: string,
  notificationId: string,
): Promise<INotification> => {
  const recipientId = assertObjectId(userId, "userId");

  const _id = assertObjectId(notificationId, "notificationId");

  const notification = await Notification.findOneAndUpdate(
    {
      _id,
      recipientId,
    },
    {
      $set: {
        readAt: null,
      },
    },
    {
      new: true,
    },
  ).lean();

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  return notification;
};

/*
|--------------------------------------------------------------------------
| Mark All As Read
|--------------------------------------------------------------------------
*/

export const markAllNotificationsAsRead = async (
  userId: string,
): Promise<number> => {
  const recipientId = assertObjectId(userId, "userId");

  const result = await Notification.updateMany(
    {
      recipientId,
      readAt: null,

      $or: [
        {
          expiresAt: null,
        },
        {
          expiresAt: {
            $gt: new Date(),
          },
        },
      ],
    },
    {
      $set: {
        readAt: new Date(),
      },
    },
  );

  return result.modifiedCount;
};

/*
|--------------------------------------------------------------------------
| Delete Notification
|--------------------------------------------------------------------------
*/

export const deleteUserNotification = async (
  userId: string,
  notificationId: string,
): Promise<void> => {
  const recipientId = assertObjectId(userId, "userId");

  const _id = assertObjectId(notificationId, "notificationId");

  const result = await Notification.deleteOne({
    _id,
    recipientId,
  });

  if (result.deletedCount === 0) {
    throw ApiError.notFound("Notification not found.");
  }
};

/*
|--------------------------------------------------------------------------
| Update Delivery
|--------------------------------------------------------------------------
*/

export const updateNotificationDelivery = async (
  input: UpdateDeliveryInput,
): Promise<INotification> => {
  const _id = assertObjectId(input.notificationId, "notificationId");

  const notification = await Notification.findById(_id);

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  const delivery = notification.deliveries.find(
    (item) => item.channel === input.channel,
  );

  if (!delivery) {
    throw ApiError.notFound("Notification delivery channel not found.");
  }

  delivery.status = input.status;

  delivery.attempts += 1;

  if (input.provider) {
    delivery.provider = input.provider;
  }

  if (input.providerMessageId) {
    delivery.providerMessageId = input.providerMessageId;
  }

  if (input.errorCode) {
    delivery.errorCode = input.errorCode;
  }

  if (input.errorMessage) {
    delivery.errorMessage = input.errorMessage;
  }

  const now = new Date();

  if (input.status === NOTIFICATION_DELIVERY_STATUSES.SENT) {
    delivery.sentAt = now;
  }

  if (input.status === NOTIFICATION_DELIVERY_STATUSES.DELIVERED) {
    delivery.deliveredAt = now;
  }

  if (input.status === NOTIFICATION_DELIVERY_STATUSES.FAILED) {
    delivery.failedAt = now;
  }

  notification.status = calculateNotificationStatus(notification.deliveries);

  await notification.save();

  return notification.toObject();
};

/*
|--------------------------------------------------------------------------
| Calculate Notification Status
|--------------------------------------------------------------------------
*/

const calculateNotificationStatus = (
  deliveries: readonly NotificationDelivery[],
): NotificationPriority extends never
  ? never
  : (typeof NOTIFICATION_STATUSES)[keyof typeof NOTIFICATION_STATUSES] => {
  if (deliveries.length === 0) {
    return NOTIFICATION_STATUSES.PENDING;
  }

  const successful = deliveries.filter(
    (delivery) =>
      delivery.status === NOTIFICATION_DELIVERY_STATUSES.SENT ||
      delivery.status === NOTIFICATION_DELIVERY_STATUSES.DELIVERED,
  ).length;

  const failed = deliveries.filter(
    (delivery) => delivery.status === NOTIFICATION_DELIVERY_STATUSES.FAILED,
  ).length;

  const skipped = deliveries.filter(
    (delivery) => delivery.status === NOTIFICATION_DELIVERY_STATUSES.SKIPPED,
  ).length;

  const pending = deliveries.filter(
    (delivery) => delivery.status === NOTIFICATION_DELIVERY_STATUSES.PENDING,
  ).length;

  if (successful + skipped === deliveries.length) {
    return NOTIFICATION_STATUSES.SENT;
  }

  if (failed === deliveries.length) {
    return NOTIFICATION_STATUSES.FAILED;
  }

  if (successful + skipped > 0 && pending === 0) {
    return NOTIFICATION_STATUSES.PARTIAL;
  }

  return NOTIFICATION_STATUSES.PENDING;
};

/*
|--------------------------------------------------------------------------
| Retry Failed Delivery
|--------------------------------------------------------------------------
*/

export const resetFailedNotificationDelivery = async (
  notificationId: string,
  channel: NotificationChannel,
): Promise<INotification> => {
  const _id = assertObjectId(notificationId, "notificationId");

  const notification = await Notification.findById(_id);

  if (!notification) {
    throw ApiError.notFound("Notification not found.");
  }

  const delivery = notification.deliveries.find(
    (item) => item.channel === channel,
  );

  if (!delivery) {
    throw ApiError.notFound("Notification delivery channel not found.");
  }

  if (delivery.status !== NOTIFICATION_DELIVERY_STATUSES.FAILED) {
    throw ApiError.badRequest(
      "Only failed notification deliveries can be retried.",
    );
  }

  delivery.status = NOTIFICATION_DELIVERY_STATUSES.PENDING;

  delivery.errorCode = undefined;

  delivery.errorMessage = undefined;

  delivery.failedAt = undefined;

  await notification.save();

  return notification.toObject();
};
