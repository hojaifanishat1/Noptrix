import { Types } from "mongoose";

import { Admin } from "../admins/admin.model";
import { Employee } from "../employees/employee.model";
import { Permission } from "../permissions/permission.model";
import { Role } from "../roles/role.model";
import { User } from "../users/user.model";
import { createAuditLog } from "../audit-logs/audit-log.service";
import { loadRolePermissions } from "../../middlewares/permission.middleware";
import { ApiError } from "../../utils/ApiError";
import {
  UserMenuPermissionOverride,
  type IUserMenuPermissionOverride,
  type UserMenuPermissionEffect,
} from "./user-menu-permission-override.model";
import type {
  ManagedUserType,
  ReplaceUserMenuPermissionsInput,
} from "./user-menu-permission-override.validator";

export interface UserMenuPermissionOverrideSummary {
  readonly menuId: string;
  readonly permissionKey?: string;
  readonly effect: UserMenuPermissionEffect;
}

export interface UserMenuPermissionSnapshot {
  readonly userType: ManagedUserType;
  readonly targetId: string;
  readonly userId: string;
  readonly roleId: string;
  readonly rolePermissionKeys: readonly string[];
  readonly overrides: readonly UserMenuPermissionOverrideSummary[];
}

interface ResolvedTarget {
  readonly userId: Types.ObjectId;
  readonly roleId: Types.ObjectId;
}

const resolveTarget = async (
  userType: ManagedUserType,
  targetId: string,
): Promise<ResolvedTarget> => {
  if (!Types.ObjectId.isValid(targetId)) {
    throw ApiError.badRequest("Invalid account ID.", {
      code: "INVALID_ACCOUNT_ID",
    });
  }

  const targetObjectId = new Types.ObjectId(targetId);
  const target =
    userType === "ADMIN"
      ? await Admin.findById(targetObjectId)
          .select("userId roleId")
          .lean()
          .exec()
      : await Employee.findById(targetObjectId)
          .select("userId roleId")
          .lean()
          .exec();

  if (!target) {
    throw ApiError.notFound(
      userType === "ADMIN" ? "Admin account not found." : "Employee account not found.",
      {
        code: userType === "ADMIN" ? "ADMIN_NOT_FOUND" : "EMPLOYEE_NOT_FOUND",
      },
    );
  }

  const user = await User.findById(target.userId).select("_id").lean().exec();

  if (!user) {
    throw ApiError.notFound("Account user was not found.", {
      code: "ACCOUNT_USER_NOT_FOUND",
    });
  }

  const role = await Role.findById(target.roleId)
    .select("_id status slug")
    .lean()
    .exec();

  if (!role) {
    throw ApiError.notFound("Account role was not found.", {
      code: "ACCOUNT_ROLE_NOT_FOUND",
    });
  }

  if (role.slug.trim().toLowerCase() === "owner") {
    throw ApiError.forbidden("Owner permissions cannot be overridden.", {
      code: "OWNER_PERMISSIONS_IMMUTABLE",
    });
  }

  return {
    userId: user._id,
    roleId: role._id,
  };
};

const toOverrideSummary = (
  override: Pick<IUserMenuPermissionOverride, "menuId" | "permissionKey" | "effect">,
): UserMenuPermissionOverrideSummary => ({
  menuId: override.menuId,
  ...(override.permissionKey ? { permissionKey: override.permissionKey } : {}),
  effect: override.effect,
});

const getSnapshot = async (
  userType: ManagedUserType,
  targetId: string,
  target: ResolvedTarget,
): Promise<UserMenuPermissionSnapshot> => {
  const [role, rolePermissions, overrides] = await Promise.all([
    Role.findById(target.roleId).select("status").lean().exec(),
    loadRolePermissionsForTarget(target.roleId),
    UserMenuPermissionOverride.find({ userId: target.userId })
      .select("menuId permissionKey effect")
      .sort({ menuId: 1 })
      .lean()
      .exec(),
  ]);

  if (!role) {
    throw ApiError.notFound("Account role was not found.", {
      code: "ACCOUNT_ROLE_NOT_FOUND",
    });
  }

  return {
    userType,
    targetId,
    userId: target.userId.toString(),
    roleId: target.roleId.toString(),
    rolePermissionKeys: role.status === "ACTIVE" ? rolePermissions : [],
    overrides: overrides.map(toOverrideSummary),
  };
};

const loadRolePermissionsForTarget = async (
  roleId: Types.ObjectId,
): Promise<string[]> => {
  const role = await Role.findById(roleId).select("status").lean().exec();

  if (!role || role.status !== "ACTIVE") {
    return [];
  }

  return loadRolePermissions(roleId.toString());
};

export const getUserMenuPermissions = async (
  userType: ManagedUserType,
  targetId: string,
): Promise<UserMenuPermissionSnapshot> => {
  const target = await resolveTarget(userType, targetId);

  return getSnapshot(userType, targetId, target);
};

export const replaceUserMenuPermissions = async (
  userType: ManagedUserType,
  targetId: string,
  input: ReplaceUserMenuPermissionsInput,
  actorId: string,
  auditContext: {
    readonly method: string;
    readonly path: string;
    readonly ipAddress?: string;
    readonly userAgent?: string;
  },
): Promise<UserMenuPermissionSnapshot> => {
  const target = await resolveTarget(userType, targetId);

  if (!Types.ObjectId.isValid(actorId)) {
    throw ApiError.internal("Authenticated Owner ID is invalid.", {
      code: "INVALID_OWNER_ID",
    });
  }

  const desired = new Map<string, UserMenuPermissionOverrideSummary>();

  for (const override of input.overrides) {
    const menuId = override.menuId.trim().toLowerCase();

    if (desired.has(menuId)) {
      throw ApiError.badRequest("Menu permissions contain duplicate entries.", {
        code: "DUPLICATE_MENU_PERMISSION",
      });
    }

    if (override.effect === "INHERIT") {
      continue;
    }

    const permissionKey = override.permissionKey?.trim().toLowerCase();

    desired.set(menuId, {
      menuId,
      ...(permissionKey ? { permissionKey } : {}),
      effect: override.effect,
    });
  }

  const permissionKeys = [
    ...new Set(
      [...desired.values()]
        .map((override) => override.permissionKey)
        .filter((key): key is string => Boolean(key)),
    ),
  ];

  if (permissionKeys.length > 0) {
    const validKeys = await Permission.find({
      key: { $in: permissionKeys },
      status: "ACTIVE",
    })
      .distinct("key")
      .exec();

    const validKeySet = new Set(validKeys);
    const invalidKeys = permissionKeys.filter((key) => !validKeySet.has(key));

    if (invalidKeys.length > 0) {
      throw ApiError.badRequest(
        `Invalid or inactive menu permission key(s): ${invalidKeys.join(", ")}`,
        {
          code: "INVALID_MENU_PERMISSION_KEY",
        },
      );
    }
  }

  const existing = await UserMenuPermissionOverride.find({
    userId: target.userId,
  })
    .lean()
    .exec();
  const existingByMenu = new Map(existing.map((item) => [item.menuId, item]));
  const changed: Array<{
    readonly menuId: string;
    readonly permissionKey?: string;
    readonly previousPermissionKey?: string;
    readonly previousValue: string;
    readonly newValue: string;
  }> = [];

  for (const current of existing) {
    const next = desired.get(current.menuId);
    const previousValue = current.effect;
    const newValue = next?.effect ?? "INHERIT";

    if (
      previousValue !== newValue ||
      current.permissionKey !== next?.permissionKey
    ) {
      changed.push({
        menuId: current.menuId,
        ...(next?.permissionKey || current.permissionKey
          ? { permissionKey: next?.permissionKey ?? current.permissionKey }
          : {}),
        ...(current.permissionKey
          ? { previousPermissionKey: current.permissionKey }
          : {}),
        previousValue,
        newValue,
      });
    }
  }

  for (const next of desired.values()) {
    if (existingByMenu.has(next.menuId)) {
      continue;
    }

    changed.push({
      menuId: next.menuId,
      ...(next.permissionKey ? { permissionKey: next.permissionKey } : {}),
      previousValue: "INHERIT",
      newValue: next.effect,
    });
  }

  const actorObjectId = new Types.ObjectId(actorId);
  const operations = [
    ...[...desired.values()].map((override) => ({
      updateOne: {
        filter: { userId: target.userId, menuId: override.menuId },
        update: {
          $set: {
            effect: override.effect,
            updatedBy: actorObjectId,
            ...(override.permissionKey
              ? { permissionKey: override.permissionKey }
              : {}),
          },
          ...(override.permissionKey
            ? {}
            : { $unset: { permissionKey: "" } }),
          $setOnInsert: {
            userId: target.userId,
            menuId: override.menuId,
            createdBy: actorObjectId,
          },
        },
        upsert: true,
      },
    })),
    ...existing
      .filter((override) => !desired.has(override.menuId))
      .map((override) => ({
        deleteOne: {
          filter: { _id: override._id },
        },
      })),
  ];

  if (operations.length > 0) {
    await UserMenuPermissionOverride.bulkWrite(operations);
  }

  await Promise.all(
    changed.map((change) =>
      createAuditLog({
        actorId,
        actorType: "OWNER",
        actorRole: "OWNER",
        action: "PERMISSION_CHANGED",
        resource: "user-menu-permission",
        resourceId: target.userId.toString(),
        description: "Individual user menu permission changed",
        method: auditContext.method,
        path: auditContext.path,
        ipAddress: auditContext.ipAddress,
        userAgent: auditContext.userAgent,
        metadata: {
          affectedUserId: target.userId.toString(),
          userType,
          menuId: change.menuId,
          permissionKey: change.permissionKey,
          previousPermissionKey: change.previousPermissionKey,
          previousValue: change.previousValue,
          newValue: change.newValue,
        },
      }),
    ),
  );

  return getSnapshot(userType, targetId, target);
};
