"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Loader2,
  Search,
  Settings2,
  SlidersHorizontal,
  Volume2,
} from "lucide-react";

import { notificationsApi } from "@/services/api/notifications.api";
import { getNotificationSocket } from "@/lib/socket/notification-socket";
import { unlockNotificationSound } from "@/lib/notifications/notification-sound";
import type {
  AdminNotification,
  NotificationPreferenceKey,
  NotificationPreferences,
  NotificationSummary,
} from "@/features/notifications/notification.types";
import {
  NotificationCategoryIcon,
  NotificationTypeLabel,
  relativeNotificationTime,
  safeNotificationUrl,
} from "@/features/notifications/notification-display";

const CATEGORIES = [
  { value: "", label: "All activity" },
  { value: "orders", label: "Orders" },
  { value: "products", label: "Products" },
  { value: "messages", label: "Messages" },
  { value: "payments", label: "Payments" },
  { value: "inventory", label: "Inventory" },
  { value: "system", label: "System" },
] as const;

const emptySummary: NotificationSummary = { total: 0, unread: 0, read: 0 };
const PREFERENCE_ITEMS: Array<{
  key: NotificationPreferenceKey;
  title: string;
  description: string;
}> = [
  {
    key: "inApp",
    title: "In-app notifications",
    description: "Show activity in the Admin Panel.",
  },
  {
    key: "sound",
    title: "Notification sound",
    description: "Play a subtle sound for new in-app alerts.",
  },
  {
    key: "orderAlerts",
    title: "Order alerts",
    description: "New orders, cancellations, returns, and status changes.",
  },
  {
    key: "productAlerts",
    title: "Product alerts",
    description: "Product submissions, approvals, and rejections.",
  },
  {
    key: "messageAlerts",
    title: "Message alerts",
    description: "Seller, rider, admin, and customer support messages.",
  },
  {
    key: "paymentAlerts",
    title: "Payment alerts",
    description: "Payment outcomes, refunds, and payouts.",
  },
  {
    key: "inventoryAlerts",
    title: "Inventory alerts",
    description: "Low-stock and inventory threshold notifications.",
  },
  {
    key: "systemAlerts",
    title: "System alerts",
    description: "Important operational and system announcements.",
  },
];

function getErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "Could not load notifications. Please try again.";
}

export default function AdminNotificationsPage() {
  const router = useRouter();
  const [items, setItems] = useState<AdminNotification[]>([]);
  const [summary, setSummary] = useState(emptySummary);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [category, setCategory] = useState("");
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [sort, setSort] = useState<"newest" | "oldest">("newest");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [preferences, setPreferences] =
    useState<NotificationPreferences | null>(null);
  const [pushConfigured, setPushConfigured] = useState(false);
  const [preferenceBusy, setPreferenceBusy] = useState(false);
  const [preferencesLoading, setPreferencesLoading] = useState(true);
  const [preferencesError, setPreferencesError] = useState("");

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const [result, summaryResult] = await Promise.all([
        notificationsApi.list({
          page,
          limit: 20,
          category: category || undefined,
          unreadOnly,
          sort,
          search: search || undefined,
        }),
        notificationsApi.summary(),
      ]);
      setItems(result.items);
      setTotalPages(result.pagination.totalPages);
      setSummary(summaryResult);
      setError("");
    } catch (loadError) {
      setError(getErrorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, [category, page, search, sort, unreadOnly]);

  useEffect(() => {
    void Promise.resolve().then(loadNotifications);
  }, [loadNotifications]);

  useEffect(() => {
    let active = true;
    void Promise.all([
      notificationsApi.preferences(),
      notificationsApi.browserPushConfiguration(),
    ])
      .then(([preferenceResult, pushConfiguration]) => {
        if (!active) return;
        setPreferences(preferenceResult);
        setPushConfigured(pushConfiguration.configured);
      })
      .catch((loadError: unknown) => {
        if (active) setPreferencesError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setPreferencesLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const socket = getNotificationSocket();
    if (!socket) return;
    const onNewNotification = () => {
      void loadNotifications();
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
    socket.on("notification:new", onNewNotification);
    socket.on("notification:unread-count", onUnreadCount);
    socket.on("connect", onConnect);
    return () => {
      socket.off("notification:new", onNewNotification);
      socket.off("notification:unread-count", onUnreadCount);
      socket.off("connect", onConnect);
    };
  }, [loadNotifications]);

  const submitSearch = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  };

  const markRead = async (item: AdminNotification) => {
    if (item.readAt) return;
    try {
      await notificationsApi.markRead(item._id);
      const summaryResult = await notificationsApi.summary();
      setItems((current) =>
        current.map((notification) =>
          notification._id === item._id
            ? { ...notification, readAt: new Date().toISOString() }
            : notification,
        ),
      );
      setSummary(summaryResult);
      setError("");
    } catch (markError) {
      setError(getErrorMessage(markError));
    }
  };

  const markAllRead = async () => {
    try {
      await notificationsApi.markAllRead();
      const summaryResult = await notificationsApi.summary();
      const now = new Date().toISOString();
      setItems((current) =>
        current.map((item) => ({ ...item, readAt: item.readAt ?? now })),
      );
      setSummary(summaryResult);
      setError("");
    } catch (markError) {
      setError(getErrorMessage(markError));
    }
  };

  const updatePreference = async (
    key: NotificationPreferenceKey,
    value: boolean,
  ) => {
    if (!preferences) return;
    setPreferenceBusy(true);
    setPreferencesError("");
    try {
      if (key === "sound" && value && !(await unlockNotificationSound())) {
        setPreferencesError(
          "This browser does not support notification audio.",
        );
        return;
      }
      const updated = await notificationsApi.updatePreferences({
        [key]: value,
      });
      setPreferences(updated);
      window.dispatchEvent(
        new CustomEvent("noptrix:notification-preferences", {
          detail: updated,
        }),
      );
    } catch (preferenceError) {
      setPreferencesError(getErrorMessage(preferenceError));
    } finally {
      setPreferenceBusy(false);
    }
  };

  const enableBrowserPush = async () => {
    setPreferenceBusy(true);
    setPreferencesError("");
    if (!pushConfigured) {
      setPreferencesError(
        "Browser push is not configured for this deployment.",
      );
      setPreferenceBusy(false);
      return;
    }
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !("Notification" in window)
    ) {
      setPreferencesError(
        "This browser does not support Web Push notifications.",
      );
      setPreferenceBusy(false);
      return;
    }
    try {
      const permission =
        Notification.permission === "default"
          ? await Notification.requestPermission()
          : Notification.permission;
      if (permission !== "granted") {
        setPreferencesError(
          permission === "denied"
            ? "Browser notifications are blocked. Allow them in browser settings to enable push."
            : "Browser notification permission was not granted.",
        );
        return;
      }

      const config = await notificationsApi.browserPushConfiguration();
      if (!config.configured || !config.publicKey) {
        setPreferencesError(
          "Browser push is not configured for this deployment.",
        );
        return;
      }
      const registration =
        await navigator.serviceWorker.register("/service-worker.js");
      const padding = "=".repeat((4 - (config.publicKey.length % 4)) % 4);
      const decoded = window.atob(
        config.publicKey.replace(/-/g, "+").replace(/_/g, "/") + padding,
      );
      const applicationServerKey = Uint8Array.from(decoded, (character) =>
        character.charCodeAt(0),
      );
      const subscription =
        (await registration.pushManager.getSubscription()) ??
        (await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey,
        }));
      const subscriptionJson = subscription.toJSON();
      if (
        !subscriptionJson.endpoint ||
        !subscriptionJson.keys?.p256dh ||
        !subscriptionJson.keys.auth
      ) {
        throw new Error(
          "The browser returned an incomplete push subscription.",
        );
      }
      await notificationsApi.registerBrowserPush({
        endpoint: subscriptionJson.endpoint,
        expirationTime: subscriptionJson.expirationTime,
        keys: {
          p256dh: subscriptionJson.keys.p256dh,
          auth: subscriptionJson.keys.auth,
        },
      });
      const updated = await notificationsApi.preferences();
      setPreferences(updated);
      window.dispatchEvent(
        new CustomEvent("noptrix:notification-preferences", {
          detail: updated,
        }),
      );
      setPreferencesError("");
    } catch (pushError) {
      setPreferencesError(getErrorMessage(pushError));
    } finally {
      setPreferenceBusy(false);
    }
  };

  const disableBrowserPush = async () => {
    setPreferenceBusy(true);
    setPreferencesError("");
    try {
      const registration = await navigator.serviceWorker.getRegistration("/");
      const subscription = await registration?.pushManager.getSubscription();
      if (subscription) {
        await notificationsApi.removeBrowserPush(subscription.endpoint);
        await subscription.unsubscribe();
      }
      const updated = await notificationsApi.updatePreferences({
        browserPush: false,
      });
      setPreferences(updated);
    } catch (pushError) {
      setPreferencesError(getErrorMessage(pushError));
    } finally {
      setPreferenceBusy(false);
    }
  };

  const openNotification = async (item: AdminNotification) => {
    await markRead(item);
    const target = safeNotificationUrl(item);
    if (target) router.push(target);
    else setExpandedId((current) => (current === item._id ? null : item._id));
  };

  return (
    <main className="mx-auto w-full max-w-[1440px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-end">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-medium text-muted-foreground">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span>Communication</span>
            <span aria-hidden="true">/</span>
            <span className="text-foreground">Notifications</span>
          </div>
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <Bell aria-hidden="true" className="h-5 w-5" />
            </span>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
                Notifications
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Operational updates for your authorized workspace.
              </p>
            </div>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 self-start sm:self-auto">
          <button
            type="button"
            aria-expanded={settingsOpen}
            onClick={() => setSettingsOpen((value) => !value)}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted"
          >
            <Settings2 aria-hidden="true" className="h-4 w-4" />
            Preferences
          </button>
          <button
            type="button"
            onClick={() => void markAllRead()}
            disabled={summary.unread === 0 || loading}
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-border bg-card px-3.5 text-sm font-semibold text-foreground shadow-sm transition-colors hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Check aria-hidden="true" className="h-4 w-4" />
            Mark all as read
          </button>
        </div>
      </header>

      <section
        aria-label="Notification summary"
        className="grid gap-3 sm:grid-cols-2"
      >
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Total notifications
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">
            {summary.total.toLocaleString()}
          </p>
        </div>
        <div className="rounded-2xl border border-primary/20 bg-primary/[0.04] p-4 shadow-sm sm:p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Unread
          </p>
          <p className="mt-2 text-2xl font-bold tabular-nums text-primary">
            {summary.unread.toLocaleString()}
          </p>
        </div>
      </section>

      {settingsOpen && (
        <section
          aria-label="Notification preferences"
          className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5"
        >
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
            <div>
              <h2 className="text-base font-bold text-foreground">
                Notification preferences
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Choose which authorized events appear and how this browser
                alerts you.
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground">
              <Volume2 aria-hidden="true" className="h-3.5 w-3.5" />
              Saved to your account
            </span>
          </div>
          <div className="mt-2 divide-y divide-border">
            {preferencesLoading && (
              <p className="py-4 text-sm text-muted-foreground">
                Loading your preferences...
              </p>
            )}
            {preferencesError && (
              <p
                role="alert"
                className="my-3 rounded-lg border border-destructive/25 bg-destructive/5 px-3 py-2 text-sm text-destructive"
              >
                {preferencesError}
              </p>
            )}
            {PREFERENCE_ITEMS.map((item) => {
              const enabled = preferences?.[item.key] ?? false;
              return (
                <div
                  key={item.key}
                  className="flex items-center justify-between gap-4 py-3.5"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-label={item.title}
                    aria-checked={enabled}
                    disabled={!preferences || preferenceBusy}
                    onClick={() => void updatePreference(item.key, !enabled)}
                    className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 disabled:cursor-not-allowed disabled:opacity-50 ${
                      enabled ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
                        enabled ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
            <div className="flex flex-col justify-between gap-3 py-3.5 sm:flex-row sm:items-center">
              <div>
                <p className="text-sm font-semibold text-foreground">
                  Browser push
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted-foreground">
                  Important alerts may arrive while the Admin Panel is closed.
                  Requires HTTPS and browser permission.
                </p>
              </div>
              {preferences?.browserPush ? (
                <button
                  type="button"
                  disabled={preferenceBusy}
                  onClick={() => void disableBrowserPush()}
                  className="h-9 shrink-0 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:opacity-50"
                >
                  Disable push
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!preferences || preferenceBusy || !pushConfigured}
                  onClick={() => void enableBrowserPush()}
                  className="h-9 shrink-0 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Enable browser push
                </button>
              )}
            </div>
            {!pushConfigured && (
              <p className="pb-1 text-xs text-muted-foreground">
                Browser push is not configured by this deployment. In-app
                notifications remain available.
              </p>
            )}
          </div>
        </section>
      )}

      <section className="overflow-hidden rounded-2xl border border-border bg-card shadow-sm">
        <div className="space-y-4 border-b border-border p-4 sm:p-5">
          <form
            onSubmit={submitSearch}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <label className="relative min-w-0 flex-1">
              <span className="sr-only">Search notifications</span>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              />
              <input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search title, message or reference..."
                className="h-11 w-full rounded-xl border border-border bg-background pl-9 pr-3 text-sm text-foreground outline-none transition focus:border-primary/50 focus:ring-2 focus:ring-primary/15"
              />
            </label>
            <button
              type="submit"
              className="h-11 rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
            >
              Search
            </button>
            <label className="flex h-11 items-center gap-2 rounded-xl border border-border bg-background px-3 text-sm text-muted-foreground">
              <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
              <span className="sr-only">Sort by date</span>
              <select
                value={sort}
                onChange={(event) => {
                  setPage(1);
                  setSort(event.target.value as "newest" | "oldest");
                }}
                className="bg-transparent text-sm text-foreground outline-none"
              >
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
              </select>
            </label>
          </form>

          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((item) => (
              <button
                key={item.value || "all"}
                type="button"
                onClick={() => {
                  setPage(1);
                  setCategory(item.value);
                }}
                aria-pressed={category === item.value}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  category === item.value
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
                }`}
              >
                {item.label}
              </button>
            ))}
            <span className="hidden h-5 w-px bg-border sm:block" />
            <button
              type="button"
              onClick={() => {
                setPage(1);
                setUnreadOnly((value) => !value);
              }}
              aria-pressed={unreadOnly}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                unreadOnly
                  ? "border-primary/30 bg-primary/10 text-primary"
                  : "border-border bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              Unread only
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="m-4 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span>{error}</span>
              <button
                type="button"
                onClick={() => void loadNotifications()}
                className="font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          </div>
        )}

        <div aria-live="polite">
          {loading ? (
            <div className="flex min-h-64 items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Loading notifications...
            </div>
          ) : items.length === 0 ? (
            <div className="flex min-h-64 flex-col items-center justify-center px-6 text-center">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <Bell aria-hidden="true" className="h-5 w-5" />
              </span>
              <h2 className="mt-3 text-sm font-bold text-foreground">
                No matching notifications
              </h2>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                New events will appear here when they are created for your
                account.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((item) => {
                const expanded = expandedId === item._id;
                return (
                  <li
                    key={item._id}
                    className={`relative px-4 py-4 transition-colors hover:bg-muted/30 sm:px-5 ${
                      item.readAt ? "" : "bg-primary/[0.025]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`absolute bottom-4 left-0 top-4 w-0.5 rounded-r ${
                        item.readAt ? "bg-transparent" : "bg-primary"
                      }`}
                    />
                    <div className="flex gap-3 sm:gap-4">
                      <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-background text-primary">
                        <NotificationCategoryIcon
                          type={item.type}
                          className="h-[18px] w-[18px]"
                        />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-start">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h2 className="text-sm font-bold text-foreground">
                                {item.title}
                              </h2>
                              {!item.readAt && (
                                <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-primary">
                                  New
                                </span>
                              )}
                            </div>
                            <p className="mt-1 max-w-3xl whitespace-pre-wrap text-sm leading-6 text-muted-foreground">
                              {item.message}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground">
                            <Clock3
                              aria-hidden="true"
                              className="h-3.5 w-3.5"
                            />
                            <time dateTime={item.createdAt}>
                              {relativeNotificationTime(item.createdAt)}
                            </time>
                          </div>
                        </div>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          <NotificationTypeLabel type={item.type} />
                          {item.priority !== "normal" && (
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
                                item.priority === "critical" ||
                                item.priority === "high"
                                  ? "bg-destructive/10 text-destructive"
                                  : "bg-muted text-muted-foreground"
                              }`}
                            >
                              {item.priority} priority
                            </span>
                          )}
                          {item.entityId && (
                            <span className="rounded-full border border-border px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                              Ref {item.entityId}
                            </span>
                          )}
                          <div className="ml-auto flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void openNotification(item)}
                              className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/10"
                            >
                              {safeNotificationUrl(item)
                                ? "Open"
                                : expanded
                                  ? "Hide details"
                                  : "Details"}
                            </button>
                            {!item.readAt && (
                              <button
                                type="button"
                                onClick={() => void markRead(item)}
                                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                              >
                                Mark read
                              </button>
                            )}
                          </div>
                        </div>
                        {expanded && (
                          <div className="mt-3 rounded-xl border border-border bg-muted/30 p-3 text-xs text-muted-foreground">
                            <dl className="grid gap-2 sm:grid-cols-2">
                              <div>
                                <dt className="font-semibold text-foreground">
                                  Event type
                                </dt>
                                <dd className="mt-0.5 break-all">
                                  {item.type}
                                </dd>
                              </div>
                              {item.entityType && (
                                <div>
                                  <dt className="font-semibold text-foreground">
                                    Related record
                                  </dt>
                                  <dd className="mt-0.5">{item.entityType}</dd>
                                </div>
                              )}
                              <div>
                                <dt className="font-semibold text-foreground">
                                  Received
                                </dt>
                                <dd className="mt-0.5">
                                  {new Date(item.createdAt).toLocaleString()}
                                </dd>
                              </div>
                            </dl>
                          </div>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <footer className="flex flex-col gap-3 border-t border-border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-muted-foreground">
            Page {page}
            {totalPages ? ` of ${totalPages}` : ""}
          </p>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft aria-hidden="true" className="h-4 w-4" />
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((value) => value + 1)}
              className="inline-flex h-9 items-center gap-1 rounded-lg border border-border px-3 text-xs font-semibold text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>
        </footer>
      </section>
    </main>
  );
}
