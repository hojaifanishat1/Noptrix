import type { PaginationMeta } from "@/types/api";

export interface AdminNotification {
  readonly _id: string;
  readonly recipientId: string;
  readonly type: string;
  readonly priority: "low" | "normal" | "high" | "critical";
  readonly title: string;
  readonly message: string;
  readonly entityType?: string;
  readonly entityId?: string;
  readonly targetUrl?: string;
  readonly metadata?: {
    readonly actionUrl?: string;
    readonly [key: string]: unknown;
  };
  readonly readAt?: string | null;
  readonly createdAt: string;
}

export interface NotificationSummary {
  readonly total: number;
  readonly unread: number;
  readonly read: number;
}

export interface NotificationPreferences {
  readonly inApp: boolean;
  readonly browserPush: boolean;
  readonly sound: boolean;
  readonly orderAlerts: boolean;
  readonly productAlerts: boolean;
  readonly messageAlerts: boolean;
  readonly paymentAlerts: boolean;
  readonly inventoryAlerts: boolean;
  readonly systemAlerts: boolean;
}

export type NotificationPreferenceKey = keyof NotificationPreferences;

export interface BrowserPushConfiguration {
  readonly configured: boolean;
  readonly publicKey: string | null;
}

export interface NotificationListResult {
  readonly items: AdminNotification[];
  readonly pagination: PaginationMeta;
}

export interface NotificationListQuery {
  readonly page?: number;
  readonly limit?: number;
  readonly unreadOnly?: boolean;
  readonly type?: string;
  readonly category?: string;
  readonly search?: string;
  readonly sort?: "newest" | "oldest";
}

export interface RealtimeNotification {
  readonly id: string;
  readonly type: string;
  readonly priority: AdminNotification["priority"];
  readonly title: string;
  readonly message: string;
  readonly entityType?: string;
  readonly entityId?: string;
  readonly targetUrl?: string;
  readonly readAt?: string | null;
  readonly createdAt: string;
}
