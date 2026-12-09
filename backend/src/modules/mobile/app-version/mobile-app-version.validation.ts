import { z } from "zod";

const semanticVersionSchema = z
  .string()
  .trim()
  .regex(
    /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/,
    "Version must use MAJOR.MINOR.PATCH format.",
  );

export const mobileAppVersionQuerySchema = z
  .object({
    appType: z.enum(["customer", "seller", "rider"]),
    currentVersion: semanticVersionSchema,
    platform: z.enum(["ANDROID", "IOS"]),
  })
  .strict();

export type MobileAppVersionQuery = z.infer<
  typeof mobileAppVersionQuerySchema
>;
