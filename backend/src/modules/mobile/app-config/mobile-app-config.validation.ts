import { z } from "zod";

export const mobileAppConfigParamsSchema = z
  .object({
    appType: z.enum(["customer", "seller", "rider"]),
  })
  .strict();

export type MobileAppConfigParams = z.infer<
  typeof mobileAppConfigParamsSchema
>;
