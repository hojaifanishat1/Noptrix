"use client";

import {
  AlertTriangle,
  Bell,
  CreditCard,
  MessageSquareText,
  Package,
  ShoppingBag,
  Warehouse,
} from "lucide-react";

import type { AdminNotification } from "./notification.types";

export const safeNotificationUrl = (
  notification: AdminNotification,
): string | undefined => {
  const url = notification.targetUrl ?? notification.metadata?.actionUrl;
  return typeof url === "string" && url.startsWith("/") && !url.startsWith("//")
    ? url
    : undefined;
};

export const notificationCategory = (type: string): string => {
  const normalized = type.toLowerCase();
  if (
    normalized.includes("order") ||
    normalized.includes("return") ||
    normalized.includes("delivery")
  ) {
    return "orders";
  }
  if (normalized.includes("product")) return "products";
  if (normalized.includes("message")) return "messages";
  if (
    normalized.includes("payment") ||
    normalized.includes("payout") ||
    normalized.includes("refund")
  )
    return "payments";
  if (normalized.includes("stock") || normalized.includes("inventory"))
    return "inventory";
  return "system";
};

export const relativeNotificationTime = (value: string): string => {
  const time = new Date(value).getTime();
  if (!Number.isFinite(time)) return "Recently";
  const seconds = Math.round((time - Date.now()) / 1000);
  const units: ReadonlyArray<[Intl.RelativeTimeFormatUnit, number]> = [
    ["year", 31_536_000],
    ["month", 2_592_000],
    ["week", 604_800],
    ["day", 86_400],
    ["hour", 3_600],
    ["minute", 60],
  ];
  const formatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  for (const [unit, unitSeconds] of units) {
    if (Math.abs(seconds) >= unitSeconds) {
      return formatter.format(Math.round(seconds / unitSeconds), unit);
    }
  }
  return formatter.format(seconds, "second");
};

export function NotificationCategoryIcon({
  type,
  className = "h-4 w-4",
}: {
  readonly type: string;
  readonly className?: string;
}) {
  const category = notificationCategory(type);
  if (category === "orders") {
    return <ShoppingBag aria-hidden="true" className={className} />;
  }
  if (category === "products") {
    return <Package aria-hidden="true" className={className} />;
  }
  if (category === "messages") {
    return <MessageSquareText aria-hidden="true" className={className} />;
  }
  if (category === "payments") {
    return <CreditCard aria-hidden="true" className={className} />;
  }
  if (category === "inventory") {
    return <Warehouse aria-hidden="true" className={className} />;
  }
  return <AlertTriangle aria-hidden="true" className={className} />;
}

export function NotificationTypeLabel({ type }: { readonly type: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted/50 px-2.5 py-1 text-[11px] font-semibold capitalize text-muted-foreground">
      <NotificationCategoryIcon type={type} className="h-3.5 w-3.5" />
      {notificationCategory(type)}
    </span>
  );
}

export function NotificationEmptyIcon() {
  return <Bell aria-hidden="true" className="h-6 w-6" />;
}
