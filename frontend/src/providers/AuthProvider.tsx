"use client";

import { useEffect, type ReactNode } from "react";

import { useAuthStore } from "@/stores/auth.store";
import { adminAuthApi } from "@/services/api/admin-auth.api";
import { employeeAuthApi } from "@/services/api/employee-auth.api";
import { ownerAuthApi } from "@/services/api/owner-auth.api";

import { authStorage } from "@/lib/auth/auth-storage";
import { tokenStorage } from "@/lib/auth/token-storage";

interface AuthProviderProps {
  children: ReactNode;
}

let ownerRefreshPromise:
  | ReturnType<typeof ownerAuthApi.refresh>
  | null = null;

let adminRefreshPromise:
  | ReturnType<typeof adminAuthApi.refresh>
  | null = null;

let employeeRefreshPromise:
  | ReturnType<typeof employeeAuthApi.refresh>
  | null = null;

function refreshOwnerOnce() {
  if (!ownerRefreshPromise) {
    ownerRefreshPromise = ownerAuthApi.refresh().finally(() => {
      ownerRefreshPromise = null;
    });
  }
  return ownerRefreshPromise;
}

function refreshAdminOnce() {
  if (!adminRefreshPromise) {
    adminRefreshPromise = adminAuthApi.refresh().finally(() => {
      adminRefreshPromise = null;
    });
  }
  return adminRefreshPromise;
}

function refreshEmployeeOnce() {
  if (!employeeRefreshPromise) {
    employeeRefreshPromise = employeeAuthApi.refresh().finally(() => {
      employeeRefreshPromise = null;
    });
  }
  return employeeRefreshPromise;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const setUser = useAuthStore((state) => state.setUser);
  const setLoading = useAuthStore((state) => state.setLoading);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    let mounted = true;

    const restoreSession = async (): Promise<void> => {
      try {
        const stored = authStorage.get();

        if (!stored) {
          return;
        }

        if (stored.accountType === "OWNER") {
          const response = await refreshOwnerOnce();

          if (!mounted || useAuthStore.getState().isAuthenticated) {
            return;
          }

          tokenStorage.set(response.accessToken);

          setUser({
            id: response.userId ?? stored.userId,
            email: "",
            accountType: "OWNER",
            role: "OWNER",
            isVerified: false,
            secretVerified: response.secretVerified,
          });

          return;
        }

        if (stored.accountType === "ADMIN") {
          const response = await refreshAdminOnce();

          if (
            !response.accessToken?.trim() ||
            response.user?.accountType !== "ADMIN"
          ) {
            throw new Error("Invalid ADMIN session response.");
          }

          if (!mounted || useAuthStore.getState().isAuthenticated) {
            return;
          }

          tokenStorage.set(response.accessToken);
          setUser(response.user);

          authStorage.set({
            accountType: response.user.accountType,
            userId: response.user.id,
            role: response.user.role,
          });

          return;
        }

        if (stored.accountType === "EMPLOYEE") {
          const response = await refreshEmployeeOnce();

          if (
            !response.accessToken?.trim() ||
            response.user?.accountType !== "EMPLOYEE"
          ) {
            throw new Error("Invalid EMPLOYEE session response.");
          }

          if (!mounted || useAuthStore.getState().isAuthenticated) {
            return;
          }

          tokenStorage.set(response.accessToken);
          setUser(response.user);

          authStorage.set({
            accountType: response.user.accountType,
            userId: response.user.id,
            role: response.user.role,
          });

          return;
        }

        // This frontend no longer restores Customer, Seller or Rider sessions.
        authStorage.clear();
        tokenStorage.clear();
        clearAuth();
      } catch (error: unknown) {
        console.error(
          "[AuthProvider] Session restoration failed:",
          error instanceof Error ? error.message : "Unknown error",
        );

        if (!mounted || useAuthStore.getState().isAuthenticated) {
          return;
        }

        authStorage.clear();
        tokenStorage.clear();
        clearAuth();
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    void restoreSession();

    return () => {
      mounted = false;
    };
  }, [setUser, setLoading, clearAuth]);

  return children;
}
