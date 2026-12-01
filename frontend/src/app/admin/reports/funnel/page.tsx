"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Download,
  RefreshCw,
  ShoppingCart,
  TrendingDown,
  CheckCircle2,
  Truck,
} from "lucide-react";

import { ordersAdminApi } from "@/services/api/orders-admin.api";
import type { AdminOrder, OrderStatus } from "@/features/orders/order.types";
import { AdminAuthGuard } from "@/components/common/AdminAuthGuard";
import { useAuthStore } from "@/stores/auth.store";
import { hasPermission } from "@/lib/permissions/permission";

const PAGE_SIZE = 100;
const MAX_PAGES = 1000;

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

interface FunnelStage {
  key: string;
  label: string;
  description: string;
  count: number;
  conversion: number | null;
  dropOff: number | null;
}

const stageDefinitions = [
  {
    key: "confirmed",
    label: "Confirmed",
    description: "Orders confirmed or progressed beyond confirmation",
    rank: 1,
  },
  {
    key: "processing",
    label: "Processing",
    description: "Orders in processing or a later fulfillment stage",
    rank: 2,
  },
  {
    key: "ready",
    label: "Ready to Ship",
    description: "Orders ready for dispatch or already dispatched",
    rank: 3,
  },
  {
    key: "shipped",
    label: "Shipped",
    description: "Orders shipped or progressed beyond shipping",
    rank: 4,
  },
  {
    key: "delivered",
    label: "Delivered",
    description: "Orders delivered, returned or return requested",
    rank: 5,
  },
] as const;

function getOrderRank(status: OrderStatus): number {
  switch (status) {
    case "PENDING":
      return 0;
    case "CONFIRMED":
      return 1;
    case "PROCESSING":
      return 2;
    case "READY_TO_SHIP":
      return 3;
    case "SHIPPED":
      return 4;
    case "DELIVERED":
    case "RETURN_REQUESTED":
    case "RETURNED":
      return 5;
    case "CANCELLED":
      return -1;
    default:
      return -1;
  }
}

function dateKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function errorMessage(error: unknown) {
  if (
    error &&
    typeof error === "object" &&
    "response" in error
  ) {
    const response = (
      error as {
        response?: { data?: { message?: string } };
      }
    ).response;

    if (response?.data?.message) return response.data.message;
  }

  return error instanceof Error
    ? error.message
    : "Unable to load funnel analytics.";
}

async function loadAllOrders() {
  const orders: AdminOrder[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && page <= MAX_PAGES) {
    const result = await ordersAdminApi.list({
      page,
      limit: PAGE_SIZE,
      sort: "newest",
    });

    orders.push(...result.items);
    hasNextPage = result.pagination.hasNextPage;
    page += 1;
  }

  return {
    orders,
    capped: hasNextPage,
  };
}

function exportCSV(
  orders: AdminOrder[],
  stages: FunnelStage[],
  cancelled: number,
  pending: number,
) {
  const summary = [
    ["Metric", "Count", "Conversion", "Drop-off"],
    [
      "Total Orders",
      orders.length,
      "100%",
      "0",
    ],
    ...stages.map((stage) => [
      stage.label,
      stage.count,
      stage.conversion === null
        ? ""
        : `${stage.conversion.toFixed(2)}%`,
      stage.dropOff === null
        ? ""
        : `${stage.dropOff.toFixed(2)}%`,
    ]),
    ["Pending", pending, "", ""],
    ["Cancelled", cancelled, "", ""],
  ];

  const details = [
    [],
    [
      "Order Number",
      "Created At",
      "Current Status",
      "Payment Status",
      "Fulfillment Status",
    ],
    ...orders.map((order) => [
      order.orderNumber,
      order.createdAt,
      order.status,
      order.paymentStatus,
      order.fulfillmentStatus,
    ]),
  ];

  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [...summary, ...details]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "noptrix-funnel-analytics.csv";
  link.click();

  URL.revokeObjectURL(url);
}

function Metric({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number;
  description: string;
  icon: typeof ShoppingCart;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-gray-500">{label}</span>
        <Icon className="h-5 w-5 text-blue-600" />
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
        {value.toLocaleString()}
      </p>
      <p className="mt-1 text-xs text-gray-500">{description}</p>
    </div>
  );
}

function FunnelBar({
  stage,
  total,
  previous,
  index,
}: {
  stage: FunnelStage;
  total: number;
  previous: number;
  index: number;
}) {
  const width =
    total > 0 ? Math.max((stage.count / total) * 100, stage.count > 0 ? 1 : 0) : 0;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-gray-900 dark:text-white">
            {index + 1}. {stage.label}
          </p>
          <p className="text-xs text-gray-500">{stage.description}</p>
        </div>

        <div className="text-right">
          <p className="font-bold tabular-nums text-gray-900 dark:text-white">
            {stage.count.toLocaleString()}
          </p>
          <p className="text-xs text-gray-500">
            {stage.conversion === null
              ? "—"
              : `${stage.conversion.toFixed(1)}% conversion`}
          </p>
        </div>
      </div>

      <div className="h-4 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
        <div
          className="h-full rounded-full bg-blue-600 transition-all"
          style={{ width: `${width}%` }}
        />
      </div>

      <div className="flex justify-between text-xs text-gray-500">
        <span>
          {total > 0 ? `${((stage.count / total) * 100).toFixed(1)}% of total orders` : "0%"}
        </span>
        {index > 0 && (
          <span>
            {stage.dropOff?.toFixed(1)}% drop-off from previous stage
          </span>
        )}
        {index === 0 && (
          <span>
            {previous.toLocaleString()} total orders
          </span>
        )}
      </div>
    </div>
  );
}

export default function FunnelAnalyticsPage() {
  const user = useAuthStore((state) => state.user);
  const allowed = hasPermission(user, "reports.analytics.read");

  const [allOrders, setAllOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [capped, setCapped] = useState(false);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await loadAllOrders();
      setAllOrders(result.orders);
      setCapped(result.capped);
    } catch (err) {
      setAllOrders([]);
      setCapped(false);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (allowed) void load();
  }, [allowed, load]);

  const filteredOrders = useMemo(() => {
    return allOrders.filter((order) => {
      const key = dateKey(order.createdAt);

      if (!key) return false;
      if (from && key < from) return false;
      if (to && key > to) return false;

      return true;
    });
  }, [allOrders, from, to]);

  const totalOrders = filteredOrders.length;

  const cancelled = filteredOrders.filter(
    (order) => order.status === "CANCELLED",
  ).length;

  const pending = filteredOrders.filter(
    (order) => order.status === "PENDING",
  ).length;

  const returned = filteredOrders.filter(
    (order) =>
      order.status === "RETURN_REQUESTED" ||
      order.status === "RETURNED",
  ).length;

  const stages: FunnelStage[] = useMemo(() => {
    return stageDefinitions.map((definition, index) => {
      const count = filteredOrders.filter(
        (order) => getOrderRank(order.status) >= definition.rank,
      ).length;

      const previous =
        index === 0
          ? totalOrders
          : filteredOrders.filter(
              (order) =>
                getOrderRank(order.status) >=
                stageDefinitions[index - 1].rank,
            ).length;

      const conversion =
        previous > 0 ? (count / previous) * 100 : null;

      const dropOff =
        previous > 0 ? ((previous - count) / previous) * 100 : null;

      return {
        key: definition.key,
        label: definition.label,
        description: definition.description,
        count,
        conversion,
        dropOff,
      };
    });
  }, [filteredOrders, totalOrders]);

  const delivered = stages.find(
    (stage) => stage.key === "delivered",
  )?.count ?? 0;

  const deliveryRate =
    totalOrders > 0 ? (delivered / totalOrders) * 100 : 0;

  const cancellationRate =
    totalOrders > 0 ? (cancelled / totalOrders) * 100 : 0;

  const statusBreakdown = useMemo(() => {
    const statuses: OrderStatus[] = [
      "PENDING",
      "CONFIRMED",
      "PROCESSING",
      "READY_TO_SHIP",
      "SHIPPED",
      "DELIVERED",
      "CANCELLED",
      "RETURN_REQUESTED",
      "RETURNED",
    ];

    return statuses
      .map((status) => ({
        status,
        count: filteredOrders.filter(
          (order) => order.status === status,
        ).length,
      }))
      .filter((item) => item.count > 0);
  }, [filteredOrders]);

  const maxStatus = Math.max(
    1,
    ...statusBreakdown.map((item) => item.count),
  );

  return (
    <AdminAuthGuard>
      <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
              <Activity className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
                Funnel Analytics
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Track order progression, delivery conversion and
                cancellation across the order lifecycle.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void load()}
              disabled={loading}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </button>

            <button
              type="button"
              onClick={() =>
                exportCSV(filteredOrders, stages, cancelled, pending)
              }
              disabled={loading || filteredOrders.length === 0}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50"
            >
              <Download className="h-4 w-4" />
              Export CSV
            </button>
          </div>
        </header>

        {!allowed ? (
          <div className="rounded-xl border p-5 text-sm text-gray-500">
            You do not have permission to view this report.
            Required permission: reports.analytics.read
          </div>
        ) : (
          <>
            <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <h2 className="mb-3 font-semibold text-gray-900 dark:text-white">
                Report Filters
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="space-y-1 text-sm">
                  <span className="font-medium">From date</span>
                  <input
                    type="date"
                    value={from}
                    max={to || undefined}
                    onChange={(event) => setFrom(event.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="space-y-1 text-sm">
                  <span className="font-medium">To date</span>
                  <input
                    type="date"
                    value={to}
                    min={from || undefined}
                    onChange={(event) => setTo(event.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>

              <p className="mt-3 text-xs text-gray-500">
                Date filters use the order creation date. Funnel stages
                reflect each order's current status.
              </p>
            </section>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
              >
                {error}
              </div>
            )}

            {capped && (
              <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                The report reached the 100,000-order retrieval limit.
                Older orders may be missing.
              </div>
            )}

            {loading ? (
              <div className="rounded-xl border p-10 text-center text-sm text-gray-500">
                Loading order lifecycle data...
              </div>
            ) : (
              <>
                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    label="Total Orders"
                    value={totalOrders}
                    description="Orders in selected date range"
                    icon={ShoppingCart}
                  />
                  <Metric
                    label="Delivered"
                    value={delivered}
                    description={`${deliveryRate.toFixed(1)}% of total orders`}
                    icon={CheckCircle2}
                  />
                  <Metric
                    label="Cancelled"
                    value={cancelled}
                    description={`${cancellationRate.toFixed(1)}% cancellation rate`}
                    icon={TrendingDown}
                  />
                  <Metric
                    label="Pending"
                    value={pending}
                    description="Awaiting confirmation"
                    icon={Truck}
                  />
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <div className="mb-6">
                    <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                      Order Lifecycle Funnel
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                      Stage counts are cumulative: an order in a later
                      stage is also counted in earlier stages it has
                      progressed through.
                    </p>
                  </div>

                  {totalOrders === 0 ? (
                    <p className="py-8 text-center text-sm text-gray-500">
                      No orders found for this date range.
                    </p>
                  ) : (
                    <div className="space-y-7">
                      {stages.map((stage, index) => (
                        <FunnelBar
                          key={stage.key}
                          stage={stage}
                          total={totalOrders}
                          previous={
                            index === 0
                              ? totalOrders
                              : stages[index - 1].count
                          }
                          index={index}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                  <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                    Current Order Status Breakdown
                  </h2>

                  {statusBreakdown.length === 0 ? (
                    <p className="text-sm text-gray-500">
                      No status data available.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {statusBreakdown.map((item) => (
                        <div key={item.status}>
                          <div className="mb-1 flex justify-between gap-3 text-sm">
                            <span className="text-gray-700 dark:text-gray-300">
                              {item.status.replaceAll("_", " ")}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {item.count.toLocaleString()} (
                              {totalOrders > 0
                                ? ((item.count / totalOrders) * 100).toFixed(1)
                                : "0.0"}
                              %)
                            </span>
                          </div>

                          <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                            <div
                              className="h-full rounded-full bg-blue-600"
                              style={{
                                width: `${(item.count / maxStatus) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </section>

                <section className="grid gap-3 sm:grid-cols-2">
                  <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-sm text-gray-500">
                      Return Requested / Returned
                    </p>
                    <p className="mt-2 text-2xl font-bold">
                      {returned.toLocaleString()}
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      These orders have reached the delivered stage,
                      but have a return status now.
                    </p>
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
                    <p className="text-sm text-gray-500">
                      Delivery Conversion
                    </p>
                    <p className="mt-2 text-2xl font-bold">
                      {deliveryRate.toFixed(1)}%
                    </p>
                    <p className="mt-1 text-xs text-gray-500">
                      Delivered or subsequently returned orders divided
                      by all orders in the selected period.
                    </p>
                  </div>
                </section>

                <div className="rounded-lg border border-gray-200 bg-gray-50 p-4 text-xs leading-5 text-gray-600 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-400">
                  <strong>Reporting methodology:</strong> This report
                  uses current order statuses, not historical status
                  transition events. Stage progression is inferred from
                  the order's current status. Cancelled orders are
                  excluded from progressed stages and displayed
                  separately. Returned and return-requested orders are
                  counted as having reached delivery. This is an
                  operational order funnel, not a website visit,
                  checkout or payment conversion funnel.
                </div>
              </>
            )}
          </>
        )}
      </main>
    </AdminAuthGuard>
  );
}
