import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";

import { getSettingsByCategory } from "../../settings/settings.service";

import type { SingleMobileAppSettings } from "../../settings/mobile-app/mobile-app.settings";

const MOBILE_APP_TYPES = ["customer", "seller", "rider"] as const;

type MobileAppType = (typeof MOBILE_APP_TYPES)[number];

const isMobileAppType = (value: string): value is MobileAppType =>
  MOBILE_APP_TYPES.includes(value as MobileAppType);

const toPublicAppConfig = (settings: SingleMobileAppSettings) => ({
  enabled: settings.enabled,
  maintenanceMode: settings.maintenanceMode,
  maintenanceMessage: settings.maintenanceMessage,
  minimumVersion: settings.minimumVersion,
  latestVersion: settings.latestVersion,
  forceUpdate: settings.forceUpdate,
  updateMessage: settings.updateMessage,
  androidStoreUrl: settings.androidStoreUrl,
  iosStoreUrl: settings.iosStoreUrl,
});

/**
 * GET /api/mobile/config/:appType
 *
 * Public endpoint. Returns only the requested app's
 * public configuration. Never returns credentials or secrets.
 */
export const getPublicMobileAppConfigController = asyncHandler(
  async (req: Request, res: Response) => {
    const appType = req.params.appType;

    if (typeof appType !== "string" || !isMobileAppType(appType)) {
      throw ApiError.badRequest("Unsupported mobile application type.", {
        code: "INVALID_MOBILE_APP_TYPE",
      });
    }

    const settings = await getSettingsByCategory("mobile-app");
    const appSettings = settings.values[appType];

    if (
      appSettings === null ||
      typeof appSettings !== "object" ||
      Array.isArray(appSettings)
    ) {
      throw ApiError.internal("Mobile application configuration is invalid.", {
        code: "INVALID_MOBILE_APP_CONFIGURATION",
      });
    }

    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
    );

    res.status(200).json({
      success: true,
      message: "Mobile application configuration retrieved successfully.",
      data: {
        appType,
        config: toPublicAppConfig(appSettings as SingleMobileAppSettings),
      },
    });
  },
);
