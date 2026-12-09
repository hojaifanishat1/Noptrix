import { ApiError } from "../../../utils/ApiError";

import { getSettingsByCategory } from "../../settings/settings.service";

import type { SingleMobileAppSettings } from "../../settings/mobile-app/mobile-app.settings";

import type { MobileAppVersionQuery } from "./mobile-app-version.validation";

type VersionParts = [number, number, number];

const parseVersion = (version: string): VersionParts => {
  const parts = version.split(".").map(Number);

  if (
    parts.length !== 3 ||
    parts.some((part) => !Number.isSafeInteger(part) || part < 0)
  ) {
    throw ApiError.internal("Stored mobile app version is invalid.", {
      code: "INVALID_STORED_APP_VERSION",
    });
  }

  return parts as VersionParts;
};

/**
 * Returns:
 * -1 when first version is older
 *  0 when versions are equal
 *  1 when first version is newer
 */
const compareVersions = (first: string, second: string): number => {
  const firstParts = parseVersion(first);
  const secondParts = parseVersion(second);

  for (let index = 0; index < 3; index += 1) {
    if (firstParts[index] > secondParts[index]) return 1;
    if (firstParts[index] < secondParts[index]) return -1;
  }

  return 0;
};

const getPlatformStoreUrl = (
  settings: SingleMobileAppSettings,
  platform: MobileAppVersionQuery["platform"],
): string => {
  return platform === "ANDROID"
    ? settings.androidStoreUrl
    : settings.iosStoreUrl;
};

export interface MobileAppVersionResult {
  appType: MobileAppVersionQuery["appType"];
  platform: MobileAppVersionQuery["platform"];
  currentVersion: string;
  minimumVersion: string;
  latestVersion: string;
  updateAvailable: boolean;
  forceUpdate: boolean;
  updateRequired: boolean;
  appEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  updateMessage: string;
  storeUrl: string;
}

export const checkMobileAppVersion = async (
  query: MobileAppVersionQuery,
): Promise<MobileAppVersionResult> => {
  const settingsResult = await getSettingsByCategory("mobile-app");

  const rawAppSettings = settingsResult.values[query.appType];

  if (
    rawAppSettings === null ||
    typeof rawAppSettings !== "object" ||
    Array.isArray(rawAppSettings)
  ) {
    throw ApiError.internal("Mobile application configuration is invalid.", {
      code: "INVALID_MOBILE_APP_CONFIGURATION",
    });
  }

  const settings = rawAppSettings as SingleMobileAppSettings;

  const currentVsLatest = compareVersions(
    query.currentVersion,
    settings.latestVersion,
  );

  const currentVsMinimum = compareVersions(
    query.currentVersion,
    settings.minimumVersion,
  );

  const updateAvailable = currentVsLatest < 0;
  const updateRequired = currentVsMinimum < 0;

  return {
    appType: query.appType,
    platform: query.platform,
    currentVersion: query.currentVersion,
    minimumVersion: settings.minimumVersion,
    latestVersion: settings.latestVersion,
    updateAvailable,
    forceUpdate: settings.forceUpdate,
    updateRequired: updateRequired || (settings.forceUpdate && updateAvailable),
    appEnabled: settings.enabled,
    maintenanceMode: settings.maintenanceMode,
    maintenanceMessage: settings.maintenanceMessage,
    updateMessage: settings.updateMessage,
    storeUrl: getPlatformStoreUrl(settings, query.platform),
  };
};
