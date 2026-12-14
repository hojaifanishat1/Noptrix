export const AUTH_ACCOUNT_TYPES = {
  OWNER: "OWNER",
  ADMIN: "ADMIN",
  EMPLOYEE: "EMPLOYEE",
} as const;

export type AuthAccountType =
  (typeof AUTH_ACCOUNT_TYPES)[keyof typeof AUTH_ACCOUNT_TYPES];

export interface AuthUser {
  id: string;
  email: string;
  name?: string;
  phone?: string;
  accountType: AuthAccountType;
  role?: string;
  isVerified?: boolean;
  secretVerified?: boolean;
  permissions?: string[];
  menuPermissionOverrides?: {
    menuId: string;
    permissionKey?: string;
    effect: "ALLOW" | "DENY";
  }[];
  avatarUrl?: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface LoginResponse {
  user: AuthUser;
  userId: string;
  sessionId: string;
  tokens?: {
    accessToken: string;
  };
  accessToken?: string;
  refreshToken?: string;
  expiresAt?: string;
}

export interface LoginVerificationChallenge {
  verificationRequired: true;
  challengeId: string;
  email: string;
  expiresAt: string;
  resendAvailableAt: string;
}

export interface LoginVerificationInput {
  challengeId: string;
  code: string;
}

export type LoginAttemptResponse =
  | LoginResponse
  | LoginVerificationChallenge;
