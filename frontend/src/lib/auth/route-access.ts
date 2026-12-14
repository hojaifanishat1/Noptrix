import {
  AUTH_ACCOUNT_TYPES,
  type AuthAccountType,
} from "@/types/auth";

import { ROUTES } from "@/constants/routes";

export const ACCOUNT_ROUTE_ACCESS: Record<
  AuthAccountType,
  readonly string[]
> = {
  [AUTH_ACCOUNT_TYPES.OWNER]: [ROUTES.ADMIN_PANEL],
  [AUTH_ACCOUNT_TYPES.ADMIN]: [ROUTES.ADMIN_PANEL],
  [AUTH_ACCOUNT_TYPES.EMPLOYEE]: [ROUTES.ADMIN_PANEL],
};

const matchesPath = (
  pathname: string,
  route: string,
): boolean => {
  return (
    pathname === route ||
    pathname.startsWith(`${route}/`)
  );
};

export const isProtectedRoute = (
  pathname: string,
): boolean => {
  return Object.values(ACCOUNT_ROUTE_ACCESS).some((routes) =>
    routes.some((route) => matchesPath(pathname, route)),
  );
};

export const canAccessRoute = (
  accountType: AuthAccountType,
  pathname: string,
): boolean => {
  const allowedRoutes = ACCOUNT_ROUTE_ACCESS[accountType];

  return allowedRoutes.some((route) =>
    matchesPath(pathname, route),
  );
};
