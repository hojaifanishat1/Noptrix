import { z } from "zod";

import { NOTIFICATION_TYPES } from "./notification.types";

const notificationTypes = Object.values(NOTIFICATION_TYPES) as [
  (typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES],
  ...(typeof NOTIFICATION_TYPES)[keyof typeof NOTIFICATION_TYPES][],
];

const pushEndpointSchema = z
  .string()
  .url()
  .max(4096)
  .refine(
    (value) => {
      try {
        return new URL(value).protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Push subscription endpoints must use HTTPS." },
  );

export const notificationListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true"),
  type: z.enum(notificationTypes).optional(),
  category: z
    .enum(["orders", "products", "messages", "payments", "inventory", "system"])
    .optional(),
  search: z.string().trim().max(200).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const notificationIdParamSchema = z.object({
  notificationId: z
    .string()
    .regex(/^[a-f\d]{24}$/i, "Invalid notification ID."),
});

export const notificationPreferencesSchema = z
  .object({
    inApp: z.boolean().optional(),
    browserPush: z.boolean().optional(),
    sound: z.boolean().optional(),
    orderAlerts: z.boolean().optional(),
    productAlerts: z.boolean().optional(),
    messageAlerts: z.boolean().optional(),
    paymentAlerts: z.boolean().optional(),
    inventoryAlerts: z.boolean().optional(),
    systemAlerts: z.boolean().optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one notification preference is required.",
  });

export const pushSubscriptionSchema = z
  .object({
    endpoint: pushEndpointSchema,
    expirationTime: z.number().int().positive().nullable().optional(),
    keys: z
      .object({
        p256dh: z.string().min(1).max(256),
        auth: z.string().min(1).max(256),
      })
      .strict(),
  })
  .strict();

export const removePushSubscriptionSchema = z
  .object({
    endpoint: pushEndpointSchema,
  })
  .strict();

export type NotificationListQueryInput = z.infer<
  typeof notificationListQuerySchema
>;
