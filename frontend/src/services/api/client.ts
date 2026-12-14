
import axios, {
  type AxiosError,
  type AxiosInstance,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from "axios";

import { env } from "@/config/env";
import { authStorage } from "@/lib/auth/auth-storage";
import { tokenStorage } from "@/lib/auth/token-storage";
import { useAuthStore } from "@/stores/auth.store";
import type { AuthUser } from "@/types/auth";
import type { ApiResponse } from "@/types/api";

interface RetryableRequestConfig extends InternalAxiosRequestConfig {
  _noptrixRetry?: boolean;
}

interface AdminRefreshResponse {
  readonly accessToken: string;
  readonly user: AuthUser;
  readonly userId: string;
  readonly adminId: string;
  readonly sessionId: string;
  readonly secretVerified: boolean;
}

interface OwnerRefreshResponse {
  readonly accessToken: string;
  readonly secretVerified: boolean;
}

const refreshClient: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 30_000,
});

let refreshPromise: Promise<string | null> | null = null;

const clearAuthentication = (): void => {
  tokenStorage.clear();
  authStorage.clear();
  useAuthStore.getState().clearAuth();
};

const refreshAdminSession = async (): Promise<string | null> => {
  try {
    const response = await refreshClient.post<
      ApiResponse<AdminRefreshResponse>
    >("/admin-auth/refresh", {});

    const data = response.data.data;

    if (
      !data?.accessToken?.trim() ||
      !data.user ||
      data.user.accountType !== "ADMIN"
    ) {
      throw new Error("Invalid ADMIN refresh response.");
    }

    tokenStorage.set(data.accessToken);
    useAuthStore.getState().setUser(data.user);

    authStorage.set({
      accountType: data.user.accountType,
      userId: data.user.id,
      role: data.user.role,
    });

    return data.accessToken;
  } catch {
    clearAuthentication();
    return null;
  }
};

const refreshEmployeeSession = async (): Promise<string | null> => {
  try {
    const response = await refreshClient.post<
      ApiResponse<AdminRefreshResponse>
    >("/employee-auth/refresh", {});

    const data = response.data.data;

    if (
      !data?.accessToken?.trim() ||
      !data.user ||
      data.user.accountType !== "EMPLOYEE"
    ) {
      throw new Error("Invalid employee refresh response.");
    }

    tokenStorage.set(data.accessToken);
    useAuthStore.getState().setUser(data.user);

    authStorage.set({
      accountType: data.user.accountType,
      userId: data.user.id,
      role: data.user.role,
    });

    return data.accessToken;
  } catch {
    clearAuthentication();
    return null;
  }
};

const refreshOwnerSession = async (): Promise<string | null> => {
  try {
    const response = await refreshClient.post<
      ApiResponse<OwnerRefreshResponse>
    >("/owner-auth/refresh", {});

    const data = response.data.data;

    if (!data?.accessToken?.trim()) {
      throw new Error("Invalid owner refresh response.");
    }

    tokenStorage.set(data.accessToken);

    const currentUser = useAuthStore.getState().user;

    if (currentUser) {
      useAuthStore.getState().setUser({
        ...currentUser,
        accountType: "OWNER",
        role: "OWNER",
        secretVerified: data.secretVerified,
      });
    }

    return data.accessToken;
  } catch {
    clearAuthentication();
    return null;
  }
};

const refreshAuthentication = async (): Promise<string | null> => {
  const stored = authStorage.get();

  if (!stored) {
    clearAuthentication();
    return null;
  }

  switch (stored.accountType) {
    case "ADMIN":
      return refreshAdminSession();

    case "EMPLOYEE":
      return refreshEmployeeSession();

    case "OWNER":
      return refreshOwnerSession();

    default:
      clearAuthentication();
      return null;
  }
};

const getRefreshedAccessToken = async (): Promise<string | null> => {
  if (!refreshPromise) {
    refreshPromise = refreshAuthentication().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
};

const apiClient: AxiosInstance = axios.create({
  baseURL: env.apiUrl,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
  timeout: 30_000,
});

apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const accessToken = tokenStorage.get();

    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    if (
      typeof FormData !== "undefined" &&
      config.data instanceof FormData
    ) {
      delete config.headers["Content-Type"];
    }

    return config;
  },
  (error: AxiosError) => Promise.reject(error),
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as
      | RetryableRequestConfig
      | undefined;

    if (error.response?.status !== 401 || !originalRequest) {
      return Promise.reject(error);
    }

    if (originalRequest._noptrixRetry) {
      return Promise.reject(error);
    }

    const requestUrl = originalRequest.url ?? "";

    if (
      requestUrl.includes("/admin-auth/refresh") ||
      requestUrl.includes("/employee-auth/refresh") ||
      requestUrl.includes("/owner-auth/refresh")
    ) {
      return Promise.reject(error);
    }

    const stored = authStorage.get();

    if (
      !stored ||
      !["ADMIN", "EMPLOYEE", "OWNER"].includes(stored.accountType)
    ) {
      return Promise.reject(error);
    }

    const newAccessToken = await getRefreshedAccessToken();

    if (!newAccessToken) {
      return Promise.reject(error);
    }

    originalRequest._noptrixRetry = true;
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

    return apiClient.request(
      originalRequest as AxiosRequestConfig,
    );
  },
);

export default apiClient;
