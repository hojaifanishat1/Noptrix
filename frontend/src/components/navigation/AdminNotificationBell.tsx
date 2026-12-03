"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Check, Loader2, X } from "lucide-react";

import { notificationsApi } from "@/services/api/notifications.api";
import { getNotificationSocket } from "@/lib/socket/notification-socket";
import { playNotificationSound } from "@/lib/notifications/notification-sound";
import type {
  AdminNotification,
  NotificationPreferences,
  NotificationSummary,
  RealtimeNotification,
} from "@/features/notifications/notification.types";
import {
  NotificationCategoryIcon,
  NotificationEmptyIcon,
  relativeNotificationTime,
  safeNotificationUrl,
} from "@/features/notifications/notification-display";

const initialSummary: NotificationSummary = { total: 0, unread: 0, read: 0 };

function messageFromError(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Notifications could not be loaded.";
}

export default function AdminNotificationBell() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [summary, setSummary] = useState(initialSummary);
  const [toast, setToast] = useState<RealtimeNotification | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const soundEnabledRef = useRef(false);
  const seenNotificationIdsRef = useRef(new Set<string>());

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const [list, count] = await Promise.all([
        notificationsApi.list({ page: 1, limit: 6 }),
        notificationsApi.summary(),
      ]);
      setNotifications(list.items);
      setSummary(count);
      setError("");
    } catch (loadError) {
      setError(messageFromError(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadNotifications);
    const socket = getNotificationSocket();
    if (!socket) return;

    const onNew = (notification: RealtimeNotification) => {
      if (seenNotificationIdsRef.current.has(notification.id)) return;
      seenNotificationIdsRef.current.add(notification.id);
      if (seenNotificationIdsRef.current.size > 250) {
        const oldestId = seenNotificationIdsRef.current.values().next().value;
        if (oldestId) seenNotificationIdsRef.current.delete(oldestId);
      }
      setNotifications((current) =>
        [
          {
            ...notification,
            _id: notification.id,
            recipientId: "",
          },
          ...current.filter((item) => item._id !== notification.id),
        ].slice(0, 6),
      );
      setToast(notification);
      if (soundEnabledRef.current) playNotificationSound();
    };
    const onUnreadCount = (payload: { readonly unreadCount: number }) => {
      if (Number.isFinite(payload?.unreadCount)) {
        setSummary((current) => ({
          ...current,
          unread: payload.unreadCount,
          total: Math.max(current.total, payload.unreadCount),
          read: Math.max(current.total - payload.unreadCount, 0),
        }));
      }
    };
    const onConnect = () => {
      void loadNotifications();
    };
    const onNotificationRead = (payload: {
      readonly notificationId: string;
      readonly readAt: string;
    }) => {
      setNotifications((current) =>
        current.map((item) =>
          item._id === payload.notificationId
            ? { ...item, readAt: payload.readAt }
            : item,
        ),
      );
    };
    const onNotificationsRead = (payload: { readonly readAt: string }) => {
      setNotifications((current) =>
        current.map((item) => ({
          ...item,
          readAt: item.readAt ?? payload.readAt,
        })),
      );
    };

    socket.on("notification:new", onNew);
    socket.on("notification:unread-count", onUnreadCount);
    socket.on("notification:read", onNotificationRead);
    socket.on("notification:read-all", onNotificationsRead);
    socket.on("connect", onConnect);
    return () => {
      socket.off("notification:new", onNew);
      socket.off("notification:unread-count", onUnreadCount);
      socket.off("notification:read", onNotificationRead);
      socket.off("notification:read-all", onNotificationsRead);
      socket.off("connect", onConnect);
    };
  }, [loadNotifications]);

  useEffect(() => {
    let active = true;
    const onPreferencesChanged = (event: Event) => {
      const preferences = (event as CustomEvent<NotificationPreferences>)
        .detail;
      if (preferences) soundEnabledRef.current = preferences.sound;
    };
    window.addEventListener(
      "noptrix:notification-preferences",
      onPreferencesChanged,
    );
    void notificationsApi
      .preferences()
      .then((preferences) => {
        if (active) soundEnabledRef.current = preferences.sound;
      })
      .catch((preferenceError: unknown) => {
        if (active) setError(messageFromError(preferenceError));
      });
    return () => {
      active = false;
      window.removeEventListener(
        "noptrix:notification-preferences",
        onPreferencesChanged,
      );
    };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timeout = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(timeout);
  }, [toast]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const markRead = async (item: AdminNotification) => {
    if (item.readAt) return;
    try {
      await notificationsApi.markRead(item._id);
      const summaryResult = await notificationsApi.summary();
      setNotifications((current) =>
        current.map((notification) =>
          notification._id === item._id
            ? { ...notification, readAt: new Date().toISOString() }
            : notification,
        ),
      );
      setSummary(summaryResult);
    } catch (markError) {
      setError(messageFromError(markError));
    }
  };

  const openNotification = async (item: AdminNotification) => {
    await markRead(item);
    setOpen(false);
    const target = safeNotificationUrl(item);
    if (target) router.push(target);
    else router.push("/admin/notifications");
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      const summaryResult = await notificationsApi.summary();
      const now = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? now })),
      );
      setSummary(summaryResult);
      setError("");
    } catch (markError) {
      setError(messageFromError(markError));
    }
  };

  return (
    <>
      <div className="relative" ref={rootRef}>
        <button
          type="button"
          aria-label={`Notifications${summary.unread ? `, ${summary.unread} unread` : ""}`}
          aria-expanded={open}
          aria-haspopup="dialog"
          onClick={() => {
            setOpen((value) => !value);
            if (!open) void loadNotifications();
          }}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
        >
          <Bell aria-hidden="true" className="h-[18px] w-[18px]" />
          {summary.unread > 0 && (
            <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full border-2 border-card bg-destructive px-1 text-[10px] font-bold leading-4 text-destructive-foreground">
              {summary.unread > 99 ? "99+" : summary.unread}
            </span>
          )}
        </button>

        {open && (
          <section
            aria-label="Recent notifications"
            className="absolute right-0 top-12 z-[90] w-[min(24rem,calc(100vw-1.5rem))] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-border px-4 py-3.5">
              <div>
                <h2 className="text-sm font-bold text-foreground">
                  Notifications
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {summary.unread
                    ? `${summary.unread} unread`
                    : "You're all caught up"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void markAllRead()}
                disabled={!summary.unread}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-primary hover:bg-primary/10 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Check aria-hidden="true" className="h-3.5 w-3.5" />
                Mark all read
              </button>
            </div>
            <div className="max-h-[min(28rem,65vh)] overflow-y-auto">
              {loading ? (
                <div className="flex items-center justify-center gap-2 px-4 py-12 text-sm text-muted-foreground">
                  <Loader2
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin"
                  />
                  Loading notifications
                </div>
              ) : error && notifications.length === 0 ? (
                <div
                  role="alert"
                  className="px-5 py-8 text-center text-sm text-destructive"
                >
                  {error}
                  <button
                    type="button"
                    onClick={() => void loadNotifications()}
                    className="mt-2 block w-full font-semibold text-primary"
                  >
                    Try again
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-10 text-center">
                  <span className="mb-3 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                    <NotificationEmptyIcon />
                  </span>
                  <p className="text-sm font-semibold text-foreground">
                    No notifications yet
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Important updates will appear here.
                  </p>
                </div>
              ) : (
                notifications.map((item) => (
                  <div
                    key={item._id}
                    className={`group flex gap-3 border-b border-border/70 px-4 py-3.5 transition-colors hover:bg-muted/50 ${
                      item.readAt ? "" : "bg-primary/[0.035]"
                    }`}
                  >
                    <span className="mt-0.5 inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <NotificationCategoryIcon type={item.type} />
                    </span>
                    <button
                      type="button"
                      onClick={() => void openNotification(item)}
                      className="min-w-0 flex-1 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
                    >
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-semibold text-foreground">
                          {item.title}
                        </span>
                        {!item.readAt && (
                          <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />
                        )}
                      </span>
                      <span className="mt-1 line-clamp-2 block text-xs leading-5 text-muted-foreground">
                        {item.message}
                      </span>
                      <span className="mt-1.5 block text-[11px] text-muted-foreground">
                        {relativeNotificationTime(item.createdAt)}
                      </span>
                    </button>
                  </div>
                ))
              )}
            </div>
            <Link
              href="/admin/notifications"
              onClick={() => setOpen(false)}
              className="block border-t border-border px-4 py-3 text-center text-sm font-semibold text-primary transition-colors hover:bg-muted/60"
            >
              View all notifications
            </Link>
          </section>
        )}
      </div>
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-20 z-[100] flex w-[min(24rem,calc(100vw-2rem))] items-start gap-3 rounded-2xl border border-border bg-card p-4 shadow-2xl"
        >
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <NotificationCategoryIcon type={toast.type} />
          </span>
          <button
            type="button"
            onClick={() => {
              setToast(null);
              const target = toast.targetUrl;
              if (target?.startsWith("/") && !target.startsWith("//"))
                router.push(target);
              else router.push("/admin/notifications");
            }}
            className="min-w-0 flex-1 text-left"
          >
            <span className="block truncate text-sm font-bold text-foreground">
              {toast.title}
            </span>
            <span className="mt-0.5 line-clamp-2 block text-xs leading-5 text-muted-foreground">
              {toast.message}
            </span>
          </button>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setToast(null)}
            className="rounded-lg p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>
      )}
    </>
  );
}
