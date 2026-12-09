import { Types } from "mongoose";

import {
  MobileDevice,
  type IMobileDevice,
  type MobileActorType,
} from "./mobile-device.model";

import type { RegisterMobileDeviceInput } from "./mobile-device.validation";

/**
 * Fields that may be updated during device registration.
 */
type MobileDeviceUpdate = Pick<
  RegisterMobileDeviceInput,
  | "token"
  | "platform"
  | "deviceId"
  | "deviceName"
  | "deviceModel"
  | "osVersion"
  | "appVersion"
  | "appBuildNumber"
  | "locale"
  | "timezone"
  | "notificationPermission"
>;

/**
 * Authenticated actor identity.
 *
 * Never populate this object from request body data.
 */
export interface MobileActorIdentity {
  actorId: Types.ObjectId;
  actorType: MobileActorType;
}

/**
 * Mobile Device Repository
 *
 * Database access only.
 * Business rules belong in the service layer.
 */
export const mobileDeviceRepository = {
  /**
   * Find a device by its FCM token.
   */
  findByToken(token: string) {
    return MobileDevice.findOne({ token });
  },

  /**
   * Find a device owned by the authenticated actor.
   */
  findByActorAndToken(
    actor: MobileActorIdentity,
    token: string,
  ) {
    return MobileDevice.findOne({
      actorId: actor.actorId,
      actorType: actor.actorType,
      token,
    });
  },

  /**
   * Create a new device record.
   *
   * The unique token index prevents duplicate registrations.
   */
  create(
    actor: MobileActorIdentity,
    input: MobileDeviceUpdate,
  ) {
    return MobileDevice.create({
      ...input,
      actorId: actor.actorId,
      actorType: actor.actorType,
      active: true,
      lastSeenAt: new Date(),
      lastRegisteredAt: new Date(),
      deactivatedAt: undefined,
    });
  },

  /**
   * Update an existing device belonging to the actor.
   *
   * Ownership fields are never accepted from input.
   */
  updateOwnedDevice(
    actor: MobileActorIdentity,
    deviceId: Types.ObjectId,
    input: Partial<MobileDeviceUpdate>,
  ) {
    return MobileDevice.findOneAndUpdate(
      {
        _id: deviceId,
        actorId: actor.actorId,
        actorType: actor.actorType,
      },
      {
        $set: {
          ...input,
          active: true,
          lastSeenAt: new Date(),
          lastRegisteredAt: new Date(),
        },
        $unset: {
          deactivatedAt: 1,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );
  },

  /**
   * List active devices belonging to the actor.
   *
   * Do not return raw results directly from controllers.
   * The service layer must remove FCM tokens from API output.
   */
  findActiveByActor(actor: MobileActorIdentity) {
    return MobileDevice.find({
      actorId: actor.actorId,
      actorType: actor.actorType,
      active: true,
    }).sort({ updatedAt: -1 });
  },

  /**
   * Find one device using both device ID and actor ownership.
   */
  findOwnedDevice(
    actor: MobileActorIdentity,
    deviceId: Types.ObjectId,
  ) {
    return MobileDevice.findOne({
      _id: deviceId,
      actorId: actor.actorId,
      actorType: actor.actorType,
    });
  },

  /**
   * Deactivate one device owned by the actor.
   */
  deactivateOwnedDevice(
    actor: MobileActorIdentity,
    deviceId: Types.ObjectId,
  ) {
    const now = new Date();

    return MobileDevice.findOneAndUpdate(
      {
        _id: deviceId,
        actorId: actor.actorId,
        actorType: actor.actorType,
        active: true,
      },
      {
        $set: {
          active: false,
          deactivatedAt: now,
          lastSeenAt: now,
        },
      },
      {
        new: true,
        runValidators: true,
      },
    );
  },

  /**
   * Deactivate every active device belonging to the actor.
   */
  async deactivateAllByActor(actor: MobileActorIdentity) {
    const now = new Date();

    const result = await MobileDevice.updateMany(
      {
        actorId: actor.actorId,
        actorType: actor.actorType,
        active: true,
      },
      {
        $set: {
          active: false,
          deactivatedAt: now,
          lastSeenAt: now,
        },
      },
    );

    return {
      matchedCount: result.matchedCount,
      modifiedCount: result.modifiedCount,
    };
  },
};

export type MobileDeviceDocument = IMobileDevice;
