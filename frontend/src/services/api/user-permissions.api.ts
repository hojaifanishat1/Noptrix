import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export type ManagedUserType = "ADMIN" | "EMPLOYEE";
export type UserMenuPermissionEffect = "ALLOW" | "DENY" | "INHERIT";

export interface UserMenuPermissionOverride {
  readonly menuId: string;
  readonly permissionKey?: string;
  readonly effect: Exclude<UserMenuPermissionEffect, "INHERIT">;
}

export interface UserMenuPermissionSnapshot {
  readonly userType: ManagedUserType;
  readonly targetId: string;
  readonly userId: string;
  readonly roleId: string;
  readonly rolePermissionKeys: readonly string[];
  readonly overrides: readonly UserMenuPermissionOverride[];
}

export interface ReplaceUserMenuPermissionsInput {
  readonly overrides: readonly {
    readonly menuId: string;
    readonly permissionKey?: string;
    readonly effect: UserMenuPermissionEffect;
  }[];
}

export const userPermissionsApi = {
  async get(
    userType: ManagedUserType,
    targetId: string,
  ): Promise<UserMenuPermissionSnapshot> {
    const response = await apiClient.get<
      ApiResponse<UserMenuPermissionSnapshot>
    >(`/user-permissions/${userType}/${targetId}`);

    return response.data.data;
  },

  async replace(
    userType: ManagedUserType,
    targetId: string,
    input: ReplaceUserMenuPermissionsInput,
  ): Promise<UserMenuPermissionSnapshot> {
    const response = await apiClient.put<
      ApiResponse<UserMenuPermissionSnapshot>
    >(`/user-permissions/${userType}/${targetId}`, input);

    return response.data.data;
  },
};
