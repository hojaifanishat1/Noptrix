import { adminAuthApi } from "@/services/api/admin-auth.api";
import { employeeAuthApi } from "@/services/api/employee-auth.api";
import { ownerAuthApi } from "@/services/api/owner-auth.api";

import { useAuthStore } from "@/stores/auth.store";
import { authStorage } from "@/lib/auth/auth-storage";
import { tokenStorage } from "@/lib/auth/token-storage";

import type {
  AuthUser,
  LoginAttemptResponse,
  LoginInput,
  LoginVerificationChallenge,
  LoginVerificationInput,
} from "@/types/auth";

const saveAuthenticatedUser = (user: AuthUser): AuthUser => {
  useAuthStore.getState().setUser(user);

  authStorage.set({
    accountType: user.accountType,
    userId: user.id,
    role: user.role,
  });

  return user;
};

/* Owner */

export const ownerLogin = async (
  input: LoginInput,
): Promise<AuthUser> => {
  const response = await ownerAuthApi.login(input);

  tokenStorage.set(response.accessToken);

  return saveAuthenticatedUser({
    id: response.userId,
    email: input.email,
    accountType: "OWNER",
    role: "OWNER",
    isVerified: false,
    secretVerified: false,
  });
};

export const ownerVerifySecret = async (
  secretCode: string,
): Promise<AuthUser> => {
  const response = await ownerAuthApi.verifySecret({ secretCode });

  tokenStorage.set(response.accessToken);

  return saveAuthenticatedUser({
    id: response.userId,
    email: useAuthStore.getState().user?.email ?? "",
    accountType: "OWNER",
    role: "OWNER",
    isVerified: true,
    secretVerified: true,
  });
};

/* Shared Admin / Employee login */

const saveStaffLogin = (
  response: LoginAttemptResponse,
  expectedAccountType: "ADMIN" | "EMPLOYEE",
): AuthUser => {
  if ("verificationRequired" in response) {
    throw new Error("Login verification was not completed.");
  }

  const accessToken =
    response.tokens?.accessToken ?? response.accessToken;

  if (
    !accessToken?.trim() ||
    !response.user ||
    response.user.accountType !== expectedAccountType
  ) {
    tokenStorage.clear();
    authStorage.clear();
    useAuthStore.getState().clearAuth();

    throw new Error(
      `Invalid ${expectedAccountType} authentication response.`,
    );
  }

  tokenStorage.set(accessToken);

  return saveAuthenticatedUser(response.user);
};

/* Admin */

export const adminLogin = async (
  input: LoginInput,
): Promise<AuthUser | LoginVerificationChallenge> => {
  const response = await adminAuthApi.login(input);

  if ("verificationRequired" in response) {
    return response;
  }

  return saveStaffLogin(response, "ADMIN");
};

export const adminVerifyLogin = async (
  input: LoginVerificationInput,
): Promise<AuthUser> => {
  const response = await adminAuthApi.verifyLogin(input);
  return saveStaffLogin(response, "ADMIN");
};

export const adminResendLoginCode = async (
  challengeId: string,
): Promise<LoginVerificationChallenge> => {
  const response = await adminAuthApi.resendLoginCode(challengeId);

  if (!("verificationRequired" in response)) {
    throw new Error("Login verification challenge was not returned.");
  }

  return response;
};

/* Employee */

export const employeeLogin = async (
  input: LoginInput,
): Promise<AuthUser | LoginVerificationChallenge> => {
  const response = await employeeAuthApi.login(input);

  if ("verificationRequired" in response) {
    return response;
  }

  return saveStaffLogin(response, "EMPLOYEE");
};

export const employeeVerifyLogin = async (
  input: LoginVerificationInput,
): Promise<AuthUser> => {
  const response = await employeeAuthApi.verifyLogin(input);
  return saveStaffLogin(response, "EMPLOYEE");
};

export const employeeResendLoginCode = async (
  challengeId: string,
): Promise<LoginVerificationChallenge> => {
  const response = await employeeAuthApi.resendLoginCode(challengeId);

  if (!("verificationRequired" in response)) {
    throw new Error("Login verification challenge was not returned.");
  }

  return response;
};

/* Logout */

export const logout = async (): Promise<void> => {
  const user = useAuthStore.getState().user;
  const stored = authStorage.get();
  const accountType = user?.accountType ?? stored?.accountType;

  try {
    switch (accountType) {
      case "OWNER":
        await ownerAuthApi.logout();
        break;

      case "ADMIN":
        await adminAuthApi.logout();
        break;

      case "EMPLOYEE":
        await employeeAuthApi.logout();
        break;

      default:
        // No Customer, Seller or Rider logout in this frontend.
        break;
    }
  } catch (error: unknown) {
    console.error(
      "[Logout] Server logout failed; clearing local session.",
      error,
    );
  } finally {
    tokenStorage.clear();
    authStorage.clear();
    useAuthStore.getState().clearAuth();
  }
};
