import {
  AUTH_ACCOUNT_TYPES,
  type AuthAccountType,
  type AuthUser,
} from "@/types/auth";

import { ROUTES } from "@/constants/routes";

export const getDefaultRouteForAccount = (
  accountType: AuthAccountType,
): string => {
  switch (accountType) {
    case AUTH_ACCOUNT_TYPES.OWNER:
    case AUTH_ACCOUNT_TYPES.ADMIN:
    case AUTH_ACCOUNT_TYPES.EMPLOYEE:
      return ROUTES.ADMIN_PANEL;

    default:
      return "/admin/login";
  }
};

export const getDefaultRouteForUser = (user: AuthUser): string => {
  return getDefaultRouteForAccount(user.accountType);
};

export const getPostAuthRedirect = (fallbackRoute: string): string => {
  if (typeof window === "undefined") {
    return fallbackRoute;
  }

  const next = new URLSearchParams(window.location.search).get("next");

  if (
    !next ||
    (!next.startsWith("/admin/") && next !== "/admin") ||
    next.startsWith("//") ||
    next.includes("\\")
  ) {
    return fallbackRoute;
  }

  const target = new URL(next, window.location.origin);

  if (
    target.origin !== window.location.origin ||
    (!target.pathname.startsWith("/admin/") &&
      target.pathname !== "/admin")
  ) {
    return fallbackRoute;
  }

  return `${target.pathname}${target.search}${target.hash}`;
};

export const getLoginRouteForAccount = (
  accountType: AuthAccountType,
): string => {
  switch (accountType) {
    case AUTH_ACCOUNT_TYPES.OWNER:
      return "/owner";

    case AUTH_ACCOUNT_TYPES.ADMIN:
      return "/admin/login";

    case AUTH_ACCOUNT_TYPES.EMPLOYEE:
      return "/employee/login";

    default:
      return "/admin/login";
  }
};
