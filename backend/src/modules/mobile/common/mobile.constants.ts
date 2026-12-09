/**
 * Shared mobile actor types.
 * These values must match authenticated backend identities.
 */
export const MOBILE_ACTOR_TYPES = {
  CUSTOMER: "CUSTOMER",
  SELLER: "SELLER",
  RIDER: "RIDER",
} as const;

export type MobileActorType =
  (typeof MOBILE_ACTOR_TYPES)[keyof typeof MOBILE_ACTOR_TYPES];

/**
 * Supported mobile operating systems.
 */
export const MOBILE_DEVICE_PLATFORMS = {
  ANDROID: "ANDROID",
  IOS: "IOS",
} as const;

export type MobileDevicePlatform =
  (typeof MOBILE_DEVICE_PLATFORMS)[keyof typeof MOBILE_DEVICE_PLATFORMS];

/**
 * Push notification permission states reported by the app.
 */
export const MOBILE_NOTIFICATION_PERMISSIONS = {
  GRANTED: "GRANTED",
  DENIED: "DENIED",
  NOT_DETERMINED: "NOT_DETERMINED",
} as const;

export type MobileNotificationPermission =
  (typeof MOBILE_NOTIFICATION_PERMISSIONS)[keyof typeof MOBILE_NOTIFICATION_PERMISSIONS];

/**
 * Supported mobile application clients.
 */
export const MOBILE_APP_TYPES = {
  CUSTOMER: "CUSTOMER",
  SELLER: "SELLER",
  RIDER: "RIDER",
} as const;

export type MobileAppType =
  (typeof MOBILE_APP_TYPES)[keyof typeof MOBILE_APP_TYPES];
