import { Types } from "mongoose";

import {
  MOBILE_ACTOR_TYPES,
  type MobileActorType,
} from "./mobile-device.model";

import {
  mobileDeviceRepository,
  type MobileActorIdentity,
} from "./mobile-device.repository";

import type {
  RegisterMobileDeviceInput,
} from "./mobile-device.validation";

/**
 * Service-level error.
 *
 * Controllers can map statusCode to an HTTP response.
 */
export class MobileDeviceServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
    public readonly code: string,
  ) {
    super(message);
    this.name = "MobileDeviceServiceError";
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

/**
 * Public device representation.
 *
 * FCM token is intentionally excluded.
 */
export interface MobileDeviceResponse {
  id: string;
  platform: string;
  deviceId?: string;
  deviceName?: string;
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
  appBuildNumber?: number;
  locale?: string;
  timezone?: string;
  notificationPermission: string;
  active: boolean;
  lastSeenAt: Date;
  lastRegisteredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Convert a database document into a safe API response.
 */
const toPublicDevice = (device: {
  _id: Types.ObjectId;
  platform: string;
  deviceId?: string;
  deviceName?: string;
  deviceModel?: string;
  osVersion?: string;
  appVersion?: string;
  appBuildNumber?: number;
  locale?: string;
  timezone?: string;
  notificationPermission: string;
  active: boolean;
  lastSeenAt: Date;
  lastRegisteredAt: Date;
  createdAt: Date;
  updatedAt: Date;
}): MobileDeviceResponse => ({
  id: device._id.toString(),
  platform: device.platform,
  ...(device.deviceId !== undefined && {
    deviceId: device.deviceId,
  }),
  ...(device.deviceName !== undefined && {
    deviceName: device.deviceName,
  }),
  ...(device.deviceModel !== undefined && {
    deviceModel: device.deviceModel,
  }),
  ...(device.osVersion !== undefined && {
    osVersion: device.osVersion,
  }),
  ...(device.appVersion !== undefined && {
    appVersion: device.appVersion,
  }),
  ...(device.appBuildNumber !== undefined && {
    appBuildNumber: device.appBuildNumber,
  }),
  ...(device.locale !== undefined && {
    locale: device.locale,
  }),
  ...(device.timezone !== undefined && {
    timezone: device.timezone,
  }),
  notificationPermission: device.notificationPermission,
  active: device.active,
  lastSeenAt: device.lastSeenAt,
  lastRegisteredAt: device.lastRegisteredAt,
  createdAt: device.createdAt,
  updatedAt: device.updatedAt,
});

/**
 * Detect MongoDB duplicate-key errors.
 */
const isDuplicateKeyError = (error: unknown): boolean => {
  if (
    typeof error !== "object" ||
    error === null ||
    !("code" in error)
  ) {
    return false;
  }

  return error.code === 11000;
};

/**
 * Validate the trusted actor identity supplied by middleware.
 */
const assertActor = (actor: MobileActorIdentity): void => {
  const allowedActorTypes: readonly MobileActorType[] = [
    MOBILE_ACTOR_TYPES.CUSTOMER,
    MOBILE_ACTOR_TYPES.SELLER,
    MOBILE_ACTOR_TYPES.RIDER,
  ];

  if (
    !Types.ObjectId.isValid(actor.actorId) ||
    !allowedActorTypes.includes(actor.actorType)
  ) {
    throw new MobileDeviceServiceError(
      "Invalid authenticated actor.",
      401,
      "INVALID_MOBILE_ACTOR",
    );
  }
};

/**
 * Mobile Device Service
 */
export const mobileDeviceService = {
  /**
   * Register a new device or refresh an existing device.
   *
   * A token already owned by another actor cannot be silently
   * transferred to the current account.
   */
  async register(
    actor: MobileActorIdentity,
    input: RegisterMobileDeviceInput,
  ): Promise<MobileDeviceResponse> {
    assertActor(actor);

    const existing = await mobileDeviceRepository.findByToken(
      input.token,
    );

    if (existing) {
      const sameOwner =
        existing.actorId.equals(actor.actorId) &&
        existing.actorType === actor.actorType;

      if (!sameOwner) {
        throw new MobileDeviceServiceError(
          "This device token is already associated with another account.",
          409,
          "MOBILE_DEVICE_TOKEN_CONFLICT",
        );
      }

      const updated = await mobileDeviceRepository.updateOwnedDevice(
        actor,
        existing._id,
        input,
      );

      if (!updated) {
        throw new MobileDeviceServiceError(
          "The registered device could not be updated.",
          409,
          "MOBILE_DEVICE_UPDATE_CONFLICT",
        );
      }

      return toPublicDevice(updated);
    }

    try {
      const created = await mobileDeviceRepository.create(
        actor,
        input,
      );

      return toPublicDevice(created);
    } catch (error) {
      /*
       * Another request may have registered the same token
       * between our initial lookup and database insertion.
       */
      if (!isDuplicateKeyError(error)) {
        throw error;
      }

      const racedDevice = await mobileDeviceRepository.findByToken(
        input.token,
      );

      if (!racedDevice) {
        throw new MobileDeviceServiceError(
          "Device registration conflicted. Please retry.",
          409,
          "MOBILE_DEVICE_REGISTRATION_CONFLICT",
        );
      }

      const sameOwner =
        racedDevice.actorId.equals(actor.actorId) &&
        racedDevice.actorType === actor.actorType;

      if (!sameOwner) {
        throw new MobileDeviceServiceError(
          "This device token is already associated with another account.",
          409,
          "MOBILE_DEVICE_TOKEN_CONFLICT",
        );
      }

      const updated = await mobileDeviceRepository.updateOwnedDevice(
        actor,
        racedDevice._id,
        input,
      );

      if (!updated) {
        throw new MobileDeviceServiceError(
          "Device registration conflicted. Please retry.",
          409,
          "MOBILE_DEVICE_REGISTRATION_CONFLICT",
        );
      }

      return toPublicDevice(updated);
    }
  },

  /**
   * List active devices for the authenticated actor.
   */
  async list(
    actor: MobileActorIdentity,
  ): Promise<MobileDeviceResponse[]> {
    assertActor(actor);

    const devices =
      await mobileDeviceRepository.findActiveByActor(actor);

    return devices.map(toPublicDevice);
  },

  /**
   * Deactivate one device owned by the authenticated actor.
   */
  async deactivate(
    actor: MobileActorIdentity,
    deviceId: string,
  ): Promise<MobileDeviceResponse> {
    assertActor(actor);

    if (!Types.ObjectId.isValid(deviceId)) {
      throw new MobileDeviceServiceError(
        "Invalid device ID.",
        400,
        "INVALID_DEVICE_ID",
      );
    }

    const deviceObjectId = new Types.ObjectId(deviceId);

    const existing = await mobileDeviceRepository.findOwnedDevice(
      actor,
      deviceObjectId,
    );

    if (!existing) {
      throw new MobileDeviceServiceError(
        "Device not found.",
        404,
        "MOBILE_DEVICE_NOT_FOUND",
      );
    }

    if (!existing.active) {
      throw new MobileDeviceServiceError(
        "Device is already inactive.",
        409,
        "MOBILE_DEVICE_ALREADY_INACTIVE",
      );
    }

    const deactivated =
      await mobileDeviceRepository.deactivateOwnedDevice(
        actor,
        deviceObjectId,
      );

    if (!deactivated) {
      throw new MobileDeviceServiceError(
        "Device could not be deactivated.",
        409,
        "MOBILE_DEVICE_DEACTIVATION_CONFLICT",
      );
    }

    return toPublicDevice(deactivated);
  },

  /**
   * Deactivate all devices belonging to the authenticated actor.
   *
   * This does not revoke backend login sessions or refresh tokens.
   */
  async deactivateAll(
    actor: MobileActorIdentity,
  ): Promise<{
    deactivatedCount: number;
  }> {
    assertActor(actor);

    const result =
      await mobileDeviceRepository.deactivateAllByActor(actor);

    return {
      deactivatedCount: result.modifiedCount,
    };
  },
};
