"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  Download,
  RefreshCw,
  ShoppingCart,
  Wallet,
  AlertTriangle,
} from "lucide-react";

import { ordersAdminApi } from "@/services/api/orders-admin.api";
import type {
  AdminOrder,
  OrderStatus,
} from "@/features/orders/order.types";

import {
  AnimatedLineGraph,
  AnimatedDonutChart,
} from "@/components/admin/analytics/AnalyticsCharts";
import { DataTable, type DataTableColumn } from "@/components/tables";

type ReportMode = "sales" | "orders" | "revenue";

const PAGE_SIZE = 100;
const MAX_PAGES = 100;

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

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

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "BDT",
      maximumFractionDigits: 2,
    }).format(value || 0);
  } catch {
    return `${currency || "BDT"} ${(value || 0).toFixed(2)}`;
  }
}

function exportCSV(rows: AdminOrder[], filename: string) {
  if (!rows.length) return;

  const headers = [
    "Order Number",
    "Order Date",
    "Customer",
    "Status",
    "Payment Status",
    "Currency",
    "Subtotal",
    "Discount",
    "Shipping",
    "Tax",
    "Total",
    "Refunded",
  ];

  const values = rows.map((order) => [
    order.orderNumber,
    order.createdAt,
    order.shippingAddress?.fullName || "",
    order.status,
    order.paymentStatus,
    order.totals?.currency || "",
    order.totals?.subtotal ?? 0,
    order.totals?.discountAmount ?? 0,
    order.totals?.shippingAmount ?? 0,
    order.totals?.taxAmount ?? 0,
    order.totals?.totalAmount ?? 0,
    order.totals?.refundedAmount ?? 0,
  ]);

  const escape = (value: unknown) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csv = [
    headers.map(escape).join(","),
    ...values.map((row) => row.map(escape).join(",")),
  ].join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function dateKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toISOString().slice(0, 10);
}

function getErrorMessage(error: unknown) {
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

    if (response?.data?.message) {
      return response.data.message;
    }
  }

  return error instanceof Error
    ? error.message
    : "Unable to load report data.";
}

export default function OrderAnalyticsPage({
  mode,
}: {
  mode: ReportMode;
}) {
  const [allOrders, setAllOrders] = useState<AdminOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [limited, setLimited] = useState(false);

  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<OrderStatus | "">("");

  const config = {
    sales: {
      title: "Sales Analytics",
      description:
        "Sales performance, order value and customer purchase trends.",
      filename: "noptrix-sales-report.csv",
    },
    orders: {
      title: "Order Analytics",
      description:
        "Order volume, fulfillment status and order activity.",
      filename: "noptrix-order-report.csv",
    },
    revenue: {
      title: "Revenue Analytics",
      description:
        "Order revenue, discounts, shipping, tax and refunds.",
      filename: "noptrix-revenue-report.csv",
    },
  }[mode];

  const loadReport = useCallback(async () => {
    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      setAllOrders([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setLimited(false);

    try {
      const collected: AdminOrder[] = [];
      let page = 1;
      let hasNextPage = true;

      while (hasNextPage && page <= MAX_PAGES) {
        const result = await ordersAdminApi.list({
          page,
          limit: PAGE_SIZE,
          sort: "newest",
        });

        collected.push(...result.items);
        hasNextPage = result.pagination.hasNextPage;
        page += 1;
      }

      setLimited(hasNextPage);
      setAllOrders(collected);
    } catch (err) {
      setAllOrders([]);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const filteredOrders = useMemo(() => {
    return allOrders.filter((order) => {
      if (status && order.status !== status) return false;

      const key = dateKey(order.createdAt);
      if (from && key < from) return false;
      if (to && key > to) return false;

      return true;
    });
  }, [allOrders, status, from, to]);

  const currencySummaries = useMemo(() => {
    const currencies = Array.from(
      new Set(
        filteredOrders.map(
          (order) => order.totals?.currency || "BDT",
        ),
      ),
    );

    return currencies.map((currency) => {
      const rows = filteredOrders.filter(
        (order) =>
          (order.totals?.currency || "BDT") === currency,
      );

      const sum = (
        selector: (order: AdminOrder) => number,
      ) =>
        rows.reduce(
          (total, order) =>
            total + Number(selector(order) || 0),
          0,
        );

      return {
        currency,
        count: rows.length,
        gross: sum(
          (order) => order.totals?.totalAmount ?? 0,
        ),
        subtotal: sum(
          (order) => order.totals?.subtotal ?? 0,
        ),
        discounts: sum(
          (order) => order.totals?.discountAmount ?? 0,
        ),
        shipping: sum(
          (order) => order.totals?.shippingAmount ?? 0,
        ),
        tax: sum(
          (order) => order.totals?.taxAmount ?? 0,
        ),
        refunds: sum(
          (order) => order.totals?.refundedAmount ?? 0,
        ),
        delivered: rows.filter(
          (order) => order.status === "DELIVERED",
        ).length,
        cancelled: rows.filter(
          (order) => order.status === "CANCELLED",
        ).length,
      };
    });
  }, [filteredOrders]);

  const dailyTrend = useMemo(() => {
    const groups = new Map<
      string,
      { orders: number; amount: number }
    >();

    for (const order of filteredOrders) {
      const key = dateKey(order.createdAt);
      if (!key) continue;

      const current = groups.get(key) ?? {
        orders: 0,
        amount: 0,
      };

      current.orders += 1;
      current.amount += Number(
        order.totals?.totalAmount ?? 0,
      );

      groups.set(key, current);
    }

    return Array.from(groups.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14)
      .map(([date, values]) => ({
        date,
        ...values,
      }));
  }, [filteredOrders]);

  const statusSummary = useMemo(
    () =>
      statuses
        .map((item) => ({
          status: item,
          count: filteredOrders.filter(
            (order) => order.status === item,
          ).length,
        }))
        .filter((item) => item.count > 0),
    [filteredOrders],
  );

  const totalOrders = filteredOrders.length;
  const deliveredOrders = filteredOrders.filter(
    (order) => order.status === "DELIVERED",
  ).length;
  const cancelledOrders = filteredOrders.filter(
    (order) => order.status === "CANCELLED",
  ).length;

  const totalRevenue = currencySummaries.reduce(
    (sum, item) => sum + item.gross,
    0,
  );

  const totalRefunds = currencySummaries.reduce(
    (sum, item) => sum + item.refunds,
    0,
  );

  const tableColumns: DataTableColumn<AdminOrder>[] = [
    {
      key: "order",
      header: "Order",
      width: "150px",
      cell: (order) => (
        <span className="font-medium">{order.orderNumber}</span>
      ),
    },
    {
      key: "customer",
      header: "Customer",
      width: "200px",
      cell: (order) => order.shippingAddress?.fullName || "—",
    },
    {
      key: "date",
      header: "Date",
      width: "140px",
      cell: (order) => new Date(order.createdAt).toLocaleDateString(),
    },
    {
      key: "status",
      header: "Status",
      width: "140px",
      cell: (order) => order.status.replaceAll("_", " "),
    },
    {
      key: "payment",
      header: "Payment",
      width: "140px",
      cell: (order) => order.paymentStatus.replaceAll("_", " "),
    },
    {
      key: "total",
      header: "Total",
      width: "160px",
      headerClassName: "text-right",
      className: "text-right font-medium",
      cell: (order) =>
        money(
          order.totals?.totalAmount ?? 0,
          order.totals?.currency || "BDT",
        ),
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-gradient-to-r from-card to-primary/[0.035] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <BarChart3 className="h-5 w-5" />
          </span>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Reports / Commerce
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
              {config.title}
            </h1>
            <p className="text-sm text-gray-500">
              {config.description}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              exportCSV(filteredOrders, config.filename)
            }
            disabled={loading || filteredOrders.length === 0}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:opacity-90 disabled:opacity-40"
          >
            <Download size={16} />
            Export CSV
          </button>

          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw
              size={16}
              className={loading ? "animate-spin" : ""}
            />
            Refresh
          </button>
        </div>
      </header>

      <section className="grid gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5 md:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span>From date</span>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(event) => setFrom(event.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>To date</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(event) => setTo(event.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Order status</span>
          <select
            value={status}
            onChange={(event) =>
              setStatus(event.target.value as OrderStatus | "")
            }
            className={inputClass}
          >
            <option value="">All statuses</option>
            {statuses.map((item) => (
              <option key={item} value={item}>
                {item.replaceAll("_", " ")}
              </option>
            ))}
          </select>
        </label>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700"
        >
          {error}
        </div>
      )}

      {limited && (
        <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-800">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          Report reached the current retrieval limit of{" "}
          {MAX_PAGES * PAGE_SIZE} orders. Older records may not be included.
          A server-side aggregation endpoint is needed for complete
          historical reporting at larger scale.
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Total Orders</span>
            <ShoppingCart size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : totalOrders.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Orders matching selected filters
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Delivered Orders</span>
            <ShoppingCart size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : deliveredOrders.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Successfully delivered
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Cancelled Orders</span>
            <AlertTriangle size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : cancelledOrders.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Cancelled order count
          </p>
        </article>

        <article className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Currencies</span>
            <Wallet size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold">
            {loading ? "—" : currencySummaries.length}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Separate currency totals below
          </p>
        </article>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {currencySummaries.map((item) => (
          <article
            key={item.currency}
            className="rounded-2xl border border-border bg-card p-5 shadow-sm"
          >
            <h2 className="font-semibold">
              {mode === "revenue"
                ? `Revenue · ${item.currency}`
                : `Order Value · ${item.currency}`}
            </h2>
            <p className="mt-3 text-2xl font-bold">
              {money(item.gross, item.currency)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {item.count.toLocaleString()} orders
            </p>
            <div className="mt-4 space-y-2 border-t pt-3 text-sm dark:border-gray-700">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Subtotal</span>
                <strong>{money(item.subtotal, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Discounts</span>
                <strong>{money(item.discounts, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Shipping</span>
                <strong>{money(item.shipping, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Tax</span>
                <strong>{money(item.tax, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Refunded</span>
                <strong>{money(item.refunds, item.currency)}</strong>
              </div>
            </div>
          </article>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <AnimatedLineGraph
          title={
            mode === "orders" || currencySummaries.length !== 1
              ? "Daily Order Volume"
              : `Daily Order Value · ${currencySummaries[0]?.currency ?? ""}`
          }
          description={
            mode === "orders" || currencySummaries.length !== 1
              ? "Daily order count from loaded and filtered records"
              : "Daily order value in the selected single currency"
          }
          data={dailyTrend.map((item) => ({
            label: item.date.slice(5),
            value:
              mode === "orders" || currencySummaries.length !== 1
                ? item.orders
                : item.amount,
          }))}
        />

        <AnimatedDonutChart
          title="Order Status Distribution"
          description="Current status mix in the filtered orders"
          data={statusSummary.map((item) => ({
            label: item.status.replaceAll("_", " "),
            value: item.count,
          }))}
        />
      </section>



      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <h2 className="mb-4 font-semibold">Order Status Breakdown</h2>

        {statusSummary.length === 0 ? (
          <p className="text-sm text-gray-500">
            No order status data available.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {statusSummary.map((item) => (
              <div
                key={item.status}
                className="rounded-lg border p-3 dark:border-gray-700"
              >
                <p className="text-xs text-gray-500">
                  {item.status.replaceAll("_", " ")}
                </p>
                <p className="mt-2 text-xl font-bold">
                  {item.count.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-semibold">Recent Matching Orders</h2>
          <span className="text-xs text-gray-500">
            {filteredOrders.length} records loaded
          </span>
        </div>

        <DataTable
          columns={tableColumns}
          data={filteredOrders.slice(0, 50)}
          getRowKey={(order, index) => order._id || String(index)}
          loading={loading}
          emptyMessage="No matching orders found."
          defaultDensity="compact"
          className="rounded-none border-0 shadow-none"
        />

        {filteredOrders.length > 50 && (
          <p className="mt-3 text-xs text-gray-500">
            Showing the latest 50 rows. Export CSV to access all
            currently loaded matching records.
          </p>
        )}
      </section>

      <p className="text-xs text-gray-500">
        {loading
          ? "Retrieving order records..."
          : `Report generated from ${filteredOrders.length} matching order records.`}
        {" "}Revenue figures are based on order totals and are not
        equivalent to settled payment transactions.
      </p>
    </main>
  );
}
