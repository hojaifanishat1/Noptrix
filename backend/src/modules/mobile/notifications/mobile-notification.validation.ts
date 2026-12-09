import { z } from "zod";

export const mobileNotificationIdParamsSchema = z
  .object({
    notificationId: z
      .string()
      .regex(/^[a-fA-F0-9]{24}$/, "Invalid notification ID."),
  })
  .strict();

export const mobileNotificationListQuerySchema = z
  .object({
    page: z.coerce
      .number()
      .int()
      .min(1)
      .max(100000)
      .default(1),

    limit: z.coerce
      .number()
      .int()
      .min(1)
      .max(100)
      .default(20),
  })
  .strict();

export type MobileNotificationIdParams = z.infer<
  typeof mobileNotificationIdParamsSchema
>;

export type MobileNotificationListQuery = z.infer<
  typeof mobileNotificationListQuerySchema
>;
