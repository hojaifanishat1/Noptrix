import { Document, Model, Schema, Types, model } from "mongoose";

export const USER_MENU_PERMISSION_EFFECTS = {
  ALLOW: "ALLOW",
  DENY: "DENY",
} as const;

export type UserMenuPermissionEffect =
  (typeof USER_MENU_PERMISSION_EFFECTS)[keyof typeof USER_MENU_PERMISSION_EFFECTS];

export interface IUserMenuPermissionOverride {
  _id: Types.ObjectId;
  userId: Types.ObjectId;
  menuId: string;
  permissionKey?: string;
  effect: UserMenuPermissionEffect;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface IUserMenuPermissionOverrideDocument
  extends IUserMenuPermissionOverride,
    Document {}

export type UserMenuPermissionOverrideModel =
  Model<IUserMenuPermissionOverrideDocument>;

const userMenuPermissionOverrideSchema =
  new Schema<IUserMenuPermissionOverrideDocument>(
    {
      userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },
      menuId: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        minlength: 2,
        maxlength: 100,
        match: /^[a-z0-9][a-z0-9-]*$/,
      },
      permissionKey: {
        type: String,
        trim: true,
        lowercase: true,
        maxlength: 200,
      },
      effect: {
        type: String,
        enum: Object.values(USER_MENU_PERMISSION_EFFECTS),
        required: true,
      },
      createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
      updatedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    },
    {
      timestamps: true,
      versionKey: false,
    },
  );

userMenuPermissionOverrideSchema.index(
  { userId: 1, menuId: 1 },
  { unique: true, name: "user_menu_permission_user_menu_unique" },
);

userMenuPermissionOverrideSchema.index(
  { userId: 1, effect: 1, permissionKey: 1 },
  { name: "user_menu_permission_denials" },
);

export const UserMenuPermissionOverride = model<
  IUserMenuPermissionOverrideDocument,
  UserMenuPermissionOverrideModel
>("UserMenuPermissionOverride", userMenuPermissionOverrideSchema);
