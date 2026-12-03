import apiClient from "./client";
import type { ApiResponse, PaginationMeta } from "@/types/api";
import type {
  AdminNotification,
  BrowserPushConfiguration,
  NotificationListQuery,
  NotificationPreferences,
  NotificationSummary,
} from "@/features/notifications/notification.types";

const BASE_PATH = "/notifications/center";

interface NotificationListApiResponse extends ApiResponse<AdminNotification[]> {
  readonly pagination: PaginationMeta;
}

export const notificationsApi = {
  async list(
    params: NotificationListQuery = {},
  ): Promise<{ items: AdminNotification[]; pagination: PaginationMeta }> {
    const response = await apiClient.get<NotificationListApiResponse>(
      BASE_PATH,
      { params },
    );
    return {
      items: response.data.data,
      pagination: response.data.pagination,
    };
  },

  async summary(): Promise<NotificationSummary> {
    const response = await apiClient.get<ApiResponse<NotificationSummary>>(
      `${BASE_PATH}/summary`,
    );
    return response.data.data;
  },

  async getById(notificationId: string): Promise<AdminNotification> {
    const response = await apiClient.get<ApiResponse<AdminNotification>>(
      `${BASE_PATH}/${encodeURIComponent(notificationId)}`,
    );
    return response.data.data;
  },

  async markRead(notificationId: string): Promise<AdminNotification> {
    const response = await apiClient.patch<ApiResponse<AdminNotification>>(
      `${BASE_PATH}/${encodeURIComponent(notificationId)}/read`,
    );
    return response.data.data;
  },

  async markAllRead(): Promise<number> {
    const response = await apiClient.patch<
      ApiResponse<{ readonly modifiedCount: number }>
    >(`${BASE_PATH}/read-all`);
    return response.data.data.modifiedCount;
  },

  async preferences(): Promise<NotificationPreferences> {
    const response = await apiClient.get<ApiResponse<NotificationPreferences>>(
      `${BASE_PATH}/preferences`,
    );
    return response.data.data;
  },

  async updatePreferences(
    preferences: Partial<NotificationPreferences>,
  ): Promise<NotificationPreferences> {
    const response = await apiClient.patch<
      ApiResponse<NotificationPreferences>
    >(`${BASE_PATH}/preferences`, preferences);
    return response.data.data;
  },

  async browserPushConfiguration(): Promise<BrowserPushConfiguration> {
    const response = await apiClient.get<ApiResponse<BrowserPushConfiguration>>(
      `${BASE_PATH}/push/config`,
    );
    return response.data.data;
  },

  async registerBrowserPush(subscription: {
    readonly endpoint: string;
    readonly expirationTime?: number | null;
    readonly keys: {
      readonly p256dh: string;
      readonly auth: string;
    };
  }): Promise<void> {
    await apiClient.post(`${BASE_PATH}/push/subscription`, subscription);
  },

  async removeBrowserPush(endpoint: string): Promise<void> {
    await apiClient.delete(`${BASE_PATH}/push/subscription`, {
      data: { endpoint },
    });
  },
};
