import { Document, Model, Schema, Types, model } from "mongoose";

/*
|--------------------------------------------------------------------------
| User Status
|--------------------------------------------------------------------------
*/

export const USER_STATUSES = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
  SUSPENDED: "SUSPENDED",
  BLOCKED: "BLOCKED",
} as const;

export type UserStatus = (typeof USER_STATUSES)[keyof typeof USER_STATUSES];

export interface IUserNotificationPreferences {
  inApp: boolean;
  browserPush: boolean;
  sound: boolean;
  orderAlerts: boolean;
  productAlerts: boolean;
  messageAlerts: boolean;
  paymentAlerts: boolean;
  inventoryAlerts: boolean;
  systemAlerts: boolean;
}

/*
|--------------------------------------------------------------------------
| User Interface
|--------------------------------------------------------------------------
*/

export interface IUser {
  _id: Types.ObjectId;

  name: string;

  email?: string;

  phone?: string;

  avatarUrl?: string;

  avatarPublicId?: string;

  notificationPreferences: IUserNotificationPreferences;

  password: string;

  status: UserStatus;

  isEmailVerified: boolean;

  isPhoneVerified: boolean;

  lastLoginAt?: Date;

  passwordChangedAt?: Date;

  failedLoginAttempts: number;

  lockedUntil?: Date;

  createdAt: Date;

  updatedAt: Date;
}

/*
|--------------------------------------------------------------------------
| User Document
|--------------------------------------------------------------------------
*/

export interface IUserDocument extends IUser, Document {}

/*
|--------------------------------------------------------------------------
| User Model
|--------------------------------------------------------------------------
*/

export type UserModel = Model<IUserDocument>;

/*
|--------------------------------------------------------------------------
| User Schema
|--------------------------------------------------------------------------
*/

const userSchema = new Schema<IUserDocument>(
  {
    name: {
      type: String,

      required: [true, "User name is required."],

      trim: true,

      minlength: [2, "User name must be at least 2 characters."],

      maxlength: [100, "User name cannot exceed 100 characters."],
    },

    email: {
      type: String,

      trim: true,

      lowercase: true,

      sparse: true,

      index: true,

      validate: {
        validator: (value?: string) => {
          if (!value) {
            return true;
          }

          return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        },

        message: "Please provide a valid email address.",
      },
    },

    phone: {
      type: String,

      trim: true,

      sparse: true,

      index: true,
    },

    avatarUrl: {
      type: String,

      trim: true,
    },

    avatarPublicId: {
      type: String,

      trim: true,
    },

    notificationPreferences: {
      inApp: { type: Boolean, default: true },
      browserPush: { type: Boolean, default: false },
      sound: { type: Boolean, default: false },
      orderAlerts: { type: Boolean, default: true },
      productAlerts: { type: Boolean, default: true },
      messageAlerts: { type: Boolean, default: true },
      paymentAlerts: { type: Boolean, default: true },
      inventoryAlerts: { type: Boolean, default: true },
      systemAlerts: { type: Boolean, default: true },
    },

    password: {
      type: String,

      required: [true, "Password is required."],

      select: false,
    },

    status: {
      type: String,

      enum: {
        values: Object.values(USER_STATUSES),

        message: "Invalid user status.",
      },

      default: USER_STATUSES.ACTIVE,

      index: true,
    },

    isEmailVerified: {
      type: Boolean,

      default: false,
    },

    isPhoneVerified: {
      type: Boolean,

      default: false,
    },

    lastLoginAt: {
      type: Date,
    },

    passwordChangedAt: {
      type: Date,
    },

    failedLoginAttempts: {
      type: Number,

      default: 0,

      min: 0,
    },

    lockedUntil: {
      type: Date,
    },
  },

  {
    timestamps: true,

    versionKey: false,
  },
);

/*
|--------------------------------------------------------------------------
| Schema Indexes
|--------------------------------------------------------------------------
*/

userSchema.index(
  {
    email: 1,
  },
  {
    unique: true,

    sparse: true,

    name: "user_email_unique",
  },
);

userSchema.index(
  {
    phone: 1,
  },
  {
    unique: true,

    sparse: true,

    name: "user_phone_unique",
  },
);

userSchema.index(
  {
    status: 1,

    createdAt: -1,
  },
  {
    name: "user_status_createdAt",
  },
);

/*
|--------------------------------------------------------------------------
| Model
|--------------------------------------------------------------------------
*/

export const User = model<IUserDocument, UserModel>("User", userSchema);
