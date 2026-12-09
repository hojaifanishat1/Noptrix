import { z } from "zod";

/*
|--------------------------------------------------------------------------
| Mobile App Settings
|--------------------------------------------------------------------------
|
| Public configuration for Customer, Seller and Rider applications.
|
| Never store API secrets, Firebase credentials, private keys,
| payment credentials or other provider secrets in this category.
|
|--------------------------------------------------------------------------
*/

const appVersionSchema = z
  .string()
  .trim()
  .regex(/^\d+\.\d+\.\d+$/, "Version must use MAJOR.MINOR.PATCH format.");

const storeUrlSchema = z.union([
  z.literal(""),
  z.url(),
]);

export const singleMobileAppSettingsSchema = z
  .object({
    enabled: z.boolean(),

    maintenanceMode: z.boolean(),

    maintenanceMessage: z.string().trim().max(500),

    minimumVersion: appVersionSchema,

    latestVersion: appVersionSchema,

    forceUpdate: z.boolean(),

    updateMessage: z.string().trim().max(500),

    androidStoreUrl: storeUrlSchema,

    iosStoreUrl: storeUrlSchema,
  })
  .strict()
  .superRefine((settings, context) => {
    const toParts = (version: string) =>
      version.split(".").map(Number);

    const minimum = toParts(settings.minimumVersion);
    const latest = toParts(settings.latestVersion);

    const minimumIsGreater =
      minimum[0] > latest[0] ||
      (minimum[0] === latest[0] && minimum[1] > latest[1]) ||
      (minimum[0] === latest[0] &&
        minimum[1] === latest[1] &&
        minimum[2] > latest[2]);

    if (minimumIsGreater) {
      context.addIssue({
        code: "custom",
        path: ["minimumVersion"],
        message: "Minimum version cannot be greater than latest version.",
      });
    }
  });

export const mobileAppSettingsSchema = z
  .object({
    customer: singleMobileAppSettingsSchema,

    seller: singleMobileAppSettingsSchema,

    rider: singleMobileAppSettingsSchema,
  })
  .strict();

export type SingleMobileAppSettings = z.infer<
  typeof singleMobileAppSettingsSchema
>;

export type MobileAppSettings = z.infer<
  typeof mobileAppSettingsSchema
>;

const createDefaultAppSettings = (): SingleMobileAppSettings => ({
  enabled: true,
  maintenanceMode: false,
  maintenanceMessage: "The app is temporarily under maintenance.",
  minimumVersion: "1.0.0",
  latestVersion: "1.0.0",
  forceUpdate: false,
  updateMessage: "A new version is available. Please update the app.",
  androidStoreUrl: "",
  iosStoreUrl: "",
});

export const DEFAULT_MOBILE_APP_SETTINGS = {
  customer: createDefaultAppSettings(),
  seller: createDefaultAppSettings(),
  rider: createDefaultAppSettings(),
} satisfies MobileAppSettings;
