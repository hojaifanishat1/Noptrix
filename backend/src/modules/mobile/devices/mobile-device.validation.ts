import { z } from "zod";

import {
  MOBILE_DEVICE_PLATFORMS,
  MOBILE_NOTIFICATION_PERMISSIONS,
} from "./mobile-device.model";

/**
 * Register or refresh a mobile device.
 *
 * Actor identity is deliberately excluded.
 * It must come from the authenticated request context.
 */
export const registerMobileDeviceSchema = z
  .object({
    token: z
      .string()
      .trim()
      .min(20, "A valid FCM token is required.")
      .max(4096, "FCM token is too long."),

    platform: z.enum([
      MOBILE_DEVICE_PLATFORMS.ANDROID,
      MOBILE_DEVICE_PLATFORMS.IOS,
    ]),

    deviceId: z
      .string()
      .trim()
      .min(1)
      .max(256)
      .optional(),

    deviceName: z
      .string()
      .trim()
      .max(200)
      .optional(),

    deviceModel: z
      .string()
      .trim()
      .max(200)
      .optional(),

    osVersion: z
      .string()
      .trim()
      .max(100)
      .optional(),

    appVersion: z
      .string()
      .trim()
      .max(50)
      .optional(),

    appBuildNumber: z
      .number()
      .int()
      .positive()
      .max(2147483647)
      .optional(),

    locale: z
      .string()
      .trim()
      .max(35)
      .optional(),

    timezone: z
      .string()
      .trim()
      .max(100)
      .optional(),

    notificationPermission: z
      .enum([
        MOBILE_NOTIFICATION_PERMISSIONS.GRANTED,
        MOBILE_NOTIFICATION_PERMISSIONS.DENIED,
        MOBILE_NOTIFICATION_PERMISSIONS.NOT_DETERMINED,
      ])
      .optional(),
  })
  .strict();

/**
 * Validate a device MongoDB identifier in route params.
 */
export const mobileDeviceIdParamsSchema = z
  .object({
    deviceId: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/, "Invalid device ID."),
  })
  .strict();

/**
 * Inferred request types.
 */
export type RegisterMobileDeviceInput = z.infer<
  typeof registerMobileDeviceSchema
>;

export type MobileDeviceIdParams = z.infer<
  typeof mobileDeviceIdParamsSchema
>;
