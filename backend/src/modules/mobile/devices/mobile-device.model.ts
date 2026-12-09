import {
  Schema,
  model,
  models,
  type Model,
  Types,
} from "mongoose";

/**
 * Supported mobile platforms.
 */
import {
  MOBILE_ACTOR_TYPES,
  MOBILE_DEVICE_PLATFORMS,
  MOBILE_NOTIFICATION_PERMISSIONS,
} from "../common/mobile.constants";

import type {
  MobileActorType,
  MobileDevicePlatform,
  MobileNotificationPermission,
} from "../common/mobile.constants";

export {
  MOBILE_ACTOR_TYPES,
  MOBILE_DEVICE_PLATFORMS,
  MOBILE_NOTIFICATION_PERMISSIONS,
};

export type {
  MobileActorType,
  MobileDevicePlatform,
  MobileNotificationPermission,
};

export interface IMobileDevice {
  _id: Types.ObjectId;

  actorId: Types.ObjectId;
  actorType: MobileActorType;

  token: string;
  platform: MobileDevicePlatform;

  deviceId?: string;
  deviceName?: string;
  deviceModel?: string;

  osVersion?: string;
  appVersion?: string;
  appBuildNumber?: number;

  locale?: string;
  timezone?: string;

  notificationPermission: MobileNotificationPermission;

  active: boolean;

  lastSeenAt: Date;
  lastRegisteredAt: Date;
  deactivatedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const mobileDeviceSchema = new Schema<IMobileDevice>(
  {
    actorId: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },

    actorType: {
      type: String,
      enum: Object.values(MOBILE_ACTOR_TYPES),
      required: true,
      immutable: true,
    },

    token: {
      type: String,
      required: true,
      trim: true,
      minlength: 20,
      maxlength: 4096,
    },

    platform: {
      type: String,
      enum: Object.values(MOBILE_DEVICE_PLATFORMS),
      required: true,
    },

    deviceId: {
      type: String,
      trim: true,
      minlength: 1,
      maxlength: 256,
    },

    deviceName: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    deviceModel: {
      type: String,
      trim: true,
      maxlength: 200,
    },

    osVersion: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    appVersion: {
      type: String,
      trim: true,
      maxlength: 50,
    },

    appBuildNumber: {
      type: Number,
      min: 1,
      max: 2147483647,
    },

    locale: {
      type: String,
      trim: true,
      maxlength: 35,
    },

    timezone: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    notificationPermission: {
      type: String,
      enum: Object.values(MOBILE_NOTIFICATION_PERMISSIONS),
      default: MOBILE_NOTIFICATION_PERMISSIONS.NOT_DETERMINED,
      required: true,
    },

    active: {
      type: Boolean,
      default: true,
      required: true,
    },

    lastSeenAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    lastRegisteredAt: {
      type: Date,
      default: Date.now,
      required: true,
    },

    deactivatedAt: {
      type: Date,
      default: undefined,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "mobile_devices",
    strict: "throw",
    minimize: false,
  },
);

/**
 * One FCM token can belong to only one device record.
 *
 * Token ownership changes must be handled atomically
 * by the device service.
 */
mobileDeviceSchema.index(
  { token: 1 },
  {
    unique: true,
    name: "mobile_device_token_unique",
  },
);

/**
 * Efficient actor device listing and logout operations.
 */
mobileDeviceSchema.index(
  {
    actorType: 1,
    actorId: 1,
    active: 1,
    updatedAt: -1,
  },
  {
    name: "mobile_device_actor_active_updated",
  },
);

/**
 * Device lookup within an authenticated actor.
 */
mobileDeviceSchema.index(
  {
    actorType: 1,
    actorId: 1,
    deviceId: 1,
  },
  {
    name: "mobile_device_actor_device",
    partialFilterExpression: {
      deviceId: { $type: "string" },
    },
  },
);

/**
 * Cleanup and inactive-device maintenance.
 */
mobileDeviceSchema.index(
  {
    active: 1,
    lastSeenAt: 1,
  },
  {
    name: "mobile_device_active_last_seen",
  },
);

export const MobileDevice =
  (models.MobileDevice as Model<IMobileDevice>) ||
  model<IMobileDevice>("MobileDevice", mobileDeviceSchema);
