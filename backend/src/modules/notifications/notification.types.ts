import { Types } from "mongoose";

/*
|--------------------------------------------------------------------------
| Notification Recipients
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_RECIPIENT_TYPES = {
  USER: "USER",
  SELLER: "SELLER",
  RIDER: "RIDER",
} as const;

export type NotificationRecipientType =
  (typeof NOTIFICATION_RECIPIENT_TYPES)[keyof typeof NOTIFICATION_RECIPIENT_TYPES];

/*
|--------------------------------------------------------------------------
| Notification Types
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_TYPES = {
  JOB_APPLICATION_STATUS: "JOB_APPLICATION_STATUS",
  JOB_APPLICATION_INTERVIEW: "JOB_APPLICATION_INTERVIEW",

  ORDER_CREATED: "ORDER_CREATED",
  ORDER_STATUS: "ORDER_STATUS",
  ORDER_CANCELLED: "ORDER_CANCELLED",
  RETURN_REQUESTED: "RETURN_REQUESTED",
  REFUND_REQUESTED: "REFUND_REQUESTED",
  SELLER_MESSAGE: "SELLER_MESSAGE",
  RIDER_MESSAGE: "RIDER_MESSAGE",
  ADMIN_MESSAGE: "ADMIN_MESSAGE",
  SUPPORT_MESSAGE: "SUPPORT_MESSAGE",
  PRODUCT_SUBMITTED: "PRODUCT_SUBMITTED",
  PRODUCT_APPROVED: "PRODUCT_APPROVED",
  PRODUCT_REJECTED: "PRODUCT_REJECTED",
  LOW_STOCK: "LOW_STOCK",
  PAYMENT_STATUS: "PAYMENT_STATUS",
  PAYMENT_SUCCESS: "PAYMENT_SUCCESS",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  SELLER_PAYOUT: "SELLER_PAYOUT",
  RIDER_PAYOUT: "RIDER_PAYOUT",
  DELIVERY_STATUS: "DELIVERY_STATUS",

  PROMOTION: "PROMOTION",
  SYSTEM: "SYSTEM",
} as const;

export type NotificationType =
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES];

/*
|--------------------------------------------------------------------------
| Notification Priorities
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_PRIORITIES = {
  LOW: "low",
  NORMAL: "normal",
  HIGH: "high",
  CRITICAL: "critical",
} as const;

export type NotificationPriority =
  (typeof NOTIFICATION_PRIORITIES)[keyof typeof NOTIFICATION_PRIORITIES];

/*
|--------------------------------------------------------------------------
| Notification Status
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_STATUSES = {
  PENDING: "PENDING",
  SENT: "SENT",
  PARTIAL: "PARTIAL",
  FAILED: "FAILED",
} as const;

export type NotificationStatus =
  (typeof NOTIFICATION_STATUSES)[keyof typeof NOTIFICATION_STATUSES];

/*
|--------------------------------------------------------------------------
| Delivery Status
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_DELIVERY_STATUSES = {
  PENDING: "PENDING",
  SENT: "SENT",
  DELIVERED: "DELIVERED",
  FAILED: "FAILED",
  SKIPPED: "SKIPPED",
} as const;

export type NotificationDeliveryStatus =
  (typeof NOTIFICATION_DELIVERY_STATUSES)[keyof typeof NOTIFICATION_DELIVERY_STATUSES];

/*
|--------------------------------------------------------------------------
| Notification Channels
|--------------------------------------------------------------------------
*/

export const NOTIFICATION_CHANNELS = {
  IN_APP: "in-app",
  EMAIL: "email",
  PUSH: "push",
  SMS: "sms",
} as const;

export type NotificationChannel =
  (typeof NOTIFICATION_CHANNELS)[keyof typeof NOTIFICATION_CHANNELS];

/*
|--------------------------------------------------------------------------
| Delivery Record
|--------------------------------------------------------------------------
*/

export interface NotificationDelivery {
  channel: NotificationChannel;

  status: NotificationDeliveryStatus;

  sentAt?: Date;

  deliveredAt?: Date;

  failedAt?: Date;

  errorCode?: string;

  errorMessage?: string;

  provider?: string;

  providerMessageId?: string;

  attempts: number;
}

/*
|--------------------------------------------------------------------------
| Notification Metadata
|--------------------------------------------------------------------------
*/

export interface NotificationMetadata {
  applicationId?: string;

  vacancyId?: string;

  vacancySlug?: string;

  orderId?: string;

  paymentId?: string;

  deliveryId?: string;

  status?: string;

  previousStatus?: string;

  interviewAt?: Date | string;

  actionUrl?: string;
  actorId?: string;
  entityType?: string;
  entityId?: string;
  targetUrl?: string;

  [key: string]: unknown;
}

/*
|--------------------------------------------------------------------------
| Notification Document
|--------------------------------------------------------------------------
*/

export interface INotification {
  _id: Types.ObjectId;

  recipientId: Types.ObjectId;

  /**
   * Missing on legacy documents; treated as USER.
   */
  recipientType?: NotificationRecipientType;

  type: NotificationType;

  priority: NotificationPriority;

  title: string;

  message: string;

  channels: NotificationChannel[];

  status: NotificationStatus;

  deliveries: NotificationDelivery[];

  actorId?: Types.ObjectId;

  entityType?: string;

  entityId?: string;

  targetUrl?: string;

  metadata?: NotificationMetadata;

  readAt?: Date;

  expiresAt?: Date;

  createdAt: Date;

  updatedAt: Date;
}

/*
|--------------------------------------------------------------------------
| Create Notification Input
|--------------------------------------------------------------------------
*/

export interface CreateNotificationInput {
  recipientId: string | Types.ObjectId;

  recipientType?: NotificationRecipientType;

  type: NotificationType;

  priority?: NotificationPriority;

  title: string;

  message: string;

  actorId?: string | Types.ObjectId;

  entityType?: string;

  entityId?: string;

  targetUrl?: string;

  channels?: NotificationChannel[];

  metadata?: NotificationMetadata;

  expiresAt?: Date;
}
