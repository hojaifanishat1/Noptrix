import type { AdminLoginInput } from "./admin-auth.validator";
import type { UserMenuPermissionEffect } from "../user-permission-overrides/user-menu-permission-override.model";

export interface AdminMenuPermissionOverride {
  readonly menuId: string;
  readonly permissionKey?: string;
  readonly effect: UserMenuPermissionEffect;
}

/*
|--------------------------------------------------------------------------
| Admin Auth User
|--------------------------------------------------------------------------
*/

export interface AdminAuthUser {
  readonly id: string;
  readonly email: string;
  readonly name?: string;
  readonly phone?: string;

  readonly accountType: "ADMIN";

  readonly role?: string;

  readonly isVerified?: boolean;

  readonly secretVerified?: boolean;

  readonly permissions?: readonly string[];

  readonly menuPermissionOverrides?: readonly AdminMenuPermissionOverride[];

  readonly avatarUrl?: string;
}

/*
|--------------------------------------------------------------------------
| Admin Token Pair
|--------------------------------------------------------------------------
*/

export interface AdminTokenPair {
  readonly accessToken: string;
  readonly refreshToken?: string;
}

/*
|--------------------------------------------------------------------------
| Admin Authentication Result
|--------------------------------------------------------------------------
*/

export interface AdminAuthenticationResult {
  readonly user: AdminAuthUser;

  readonly userId: string;

  readonly adminId: string;

  readonly roleId: string;

  readonly role: string;

  readonly permissions: readonly string[];

  readonly tokens: AdminTokenPair;

  readonly sessionId: string;

  readonly secretVerified: boolean;
}

export interface AdminLoginVerificationChallenge {
  readonly verificationRequired: true;
  readonly challengeId: string;
  readonly email: string;
  readonly expiresAt: Date;
  readonly resendAvailableAt: Date;
}

export type AdminLoginResult =
  AdminAuthenticationResult | AdminLoginVerificationChallenge;

/*
|--------------------------------------------------------------------------
| Admin Refresh Result
|--------------------------------------------------------------------------
*/

export interface AdminRefreshResult {
  readonly accessToken: string;

  readonly refreshToken: string;

  readonly user: AdminAuthUser;

  readonly userId: string;

  readonly adminId: string;

  readonly sessionId: string;

  readonly secretVerified: boolean;
}

/*
|--------------------------------------------------------------------------
| Admin Secret Verification Result
|--------------------------------------------------------------------------
*/

export interface AdminSecretVerificationResult {
  readonly userId: string;

  readonly adminId: string;

  readonly accessToken: string;

  readonly sessionId: string;

  readonly secretVerified: boolean;
}

/*
|--------------------------------------------------------------------------
| Input Types
|--------------------------------------------------------------------------
*/

export type { AdminLoginInput };
