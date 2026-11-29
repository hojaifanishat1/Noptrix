"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertCircle,
  Bike,
  CreditCard,
  Package,
  Radio,
  RefreshCw,
  Search,
  ShoppingCart,
  Store,
  Truck,
  Users,
} from "lucide-react";

import apiClient from "@/services/api/client";
import { ordersAdminApi } from "@/services/api/orders-admin.api";
import { paymentsAdminApi } from "@/services/api/payments-admin.api";
import { customersApi } from "@/services/api/customers.api";
import { sellersApi } from "@/services/api/sellers.api";
import { ridersApi } from "@/services/api/riders.api";
import { systemLogsApi } from "@/services/api/system-logs.api";
import type { ApiResponse } from "@/types/api";

type LiveSection =
  | "orders"
  | "deliveries"
  | "payments"
  | "customers"
  | "sellers"
  | "riders"
  | "events";

type Row = Record<string, unknown>;

interface SectionConfig {
  title: string;
  description: string;
  icon: typeof Activity;
  columns: { label: string; keys: string[] }[];
}

const CONFIG: Record<LiveSection, SectionConfig> = {
  orders: {
    title: "Live Orders",
    description: "Monitor recent orders and their current status.",
    icon: ShoppingCart,
    columns: [
      { label: "Order", keys: ["orderNumber", "_id"] },
      { label: "Customer", keys: ["shippingAddress.fullName", "userId"] },
      { label: "Amount", keys: ["totals.totalAmount"] },
      { label: "Payment", keys: ["paymentStatus"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  deliveries: {
    title: "Live Deliveries",
    description: "Monitor delivery tracking, rider assignments and latest GPS updates.",
    icon: Truck,
    columns: [
      { label: "Order", keys: ["orderId.orderNumber", "orderId._id", "orderId"] },
      { label: "Rider", keys: ["riderId.name", "riderId.riderCode", "riderId"] },
      { label: "Status", keys: ["status"] },
      { label: "Address", keys: ["currentAddress"] },
      { label: "Latitude", keys: ["currentLatitude"] },
      { label: "Longitude", keys: ["currentLongitude"] },
      { label: "Last GPS", keys: ["lastLocationAt"] },
    ],
  },
  payments: {
    title: "Live Payments",
    description: "Monitor payment transactions, providers and payment status.",
    icon: CreditCard,
    columns: [
      { label: "Transaction", keys: ["transactionId", "_id"] },
      { label: "Order", keys: ["orderId"] },
      { label: "Amount", keys: ["amount"] },
      { label: "Method", keys: ["method"] },
      { label: "Provider", keys: ["provider"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  customers: {
    title: "Live Customers",
    description: "Monitor customer accounts and recent activity.",
    icon: Users,
    columns: [
      { label: "Customer", keys: ["name"] },
      { label: "Email", keys: ["email"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Status", keys: ["status"] },
      { label: "Orders", keys: ["totalOrders"] },
      { label: "Joined", keys: ["createdAt"] },
    ],
  },
  sellers: {
    title: "Live Sellers",
    description: "Monitor seller accounts and business status.",
    icon: Store,
    columns: [
      { label: "Business", keys: ["businessName"] },
      { label: "Seller Code", keys: ["sellerCode"] },
      { label: "Email", keys: ["email"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Type", keys: ["type"] },
      { label: "Status", keys: ["status"] },
      { label: "Created", keys: ["createdAt"] },
    ],
  },
  riders: {
    title: "Live Riders",
    description: "Monitor rider availability, onboarding and last reported GPS.",
    icon: Bike,
    columns: [
      { label: "Rider", keys: ["name"] },
      { label: "Rider Code", keys: ["riderCode"] },
      { label: "Phone", keys: ["phone"] },
      { label: "Account", keys: ["status"] },
      { label: "Availability", keys: ["isAvailable"] },
      { label: "Onboarding", keys: ["onboardingStatus"] },
      { label: "Last GPS", keys: ["lastLocationAt"] },
    ],
  },
  events: {
    title: "System Events",
    description: "Monitor application logs, errors and system activity.",
    icon: Activity,
    columns: [
      { label: "Level", keys: ["level"] },
      { label: "Source", keys: ["source"] },
      { label: "Message", keys: ["message"] },
      { label: "Method", keys: ["method"] },
      { label: "Path", keys: ["path"] },
      { label: "Time", keys: ["createdAt"] },
    ],
  },
};

function getNestedValue(row: Row, path: string): unknown {
  return path.split(".").reduce<unknown>((value, key) => {
    if (!value || typeof value !== "object") return undefined;
    return (value as Record<string, unknown>)[key];
  }, row);
}

function getCell(row: Row, keys: string[]): unknown {
  for (const key of keys) {
    const value = getNestedValue(row, key);
    if (value !== undefined && value !== null && value !== "") return value;
  }
  return "—";
}

function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";

  if (typeof value === "boolean") return value ? "Available" : "Unavailable";

  if (typeof value === "number") return value.toLocaleString();

  if (typeof value === "object") {
    const item = value as Record<string, unknown>;
    return String(item.name ?? item.orderNumber ?? item.riderCode ?? item._id ?? "—");
  }

  const text = String(value);

  if (
    /^\d{4}-\d{2}-\d{2}T/.test(text) ||
    /^\d{4}-\d{2}-\d{2}$/.test(text)
  ) {
    const date = new Date(text);
    return Number.isNaN(date.getTime()) ? text : date.toLocaleString();
  }

  return text;
}

function getError(error: unknown): string {
  const value = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    value.response?.data?.message ||
    value.message ||
    "Unable to load live operation data."
  );
}

async function loadSection(section: LiveSection): Promise<Row[]> {
  switch (section) {
    case "orders": {
      const result = await ordersAdminApi.list({
        page: 1,
        limit: 100,
        sort: "newest",
      });
      return result.items as unknown as Row[];
    }

    case "deliveries": {
      const response = await apiClient.get<
        ApiResponse<{ trackings?: Row[]; items?: Row[] }>
      >("/tracking", { params: { page: 1, limit: 100 } });

      const data = response.data.data;
      return data?.trackings ?? data?.items ?? [];
    }

    case "payments": {
      const result = await paymentsAdminApi.list({
        page: 1,
        limit: 100,
        sort: "newest",
      });
      return result.items as unknown as Row[];
    }

    case "customers": {
      const result = await customersApi.getAll({ page: 1, limit: 100 });
      return result.items as unknown as Row[];
    }

    case "sellers": {
      const result = await sellersApi.list({ page: 1, limit: 100 });
      return result.sellers as unknown as Row[];
    }

    case "riders": {
      const result = await ridersApi.list({ page: 1, limit: 100 });
      return result.riders as unknown as Row[];
    }

    case "events": {
      const result = await systemLogsApi.getAll({ page: 1, limit: 100 });
      return result.items as unknown as Row[];
    }
  }
}

export default function LiveOperationsPage({
  section,
}: {
  section: LiveSection;
}) {
  const config = CONFIG[section];
  const Icon = config.icon;

  const [rows, setRows] = useState<Row[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);

    try {
      const result = await loadSection(section);
      setRows(result);
      setError("");
      setLastUpdated(new Date());
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [section]);

  useEffect(() => {
    void load();

    const timer = window.setInterval(() => {
      void load(true);
    }, 15000);

    return () => window.clearInterval(timer);
  }, [load]);

  const filteredRows = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return rows;

    return rows.filter((row) =>
      Object.values(row).some((value) =>
        displayValue(value).toLowerCase().includes(query),
      ),
    );
  }, [rows, search]);

  const activeCount = rows.filter((row) => {
    const status = String(row.status ?? "").toLowerCase();
    return [
      "pending",
      "created",
      "processing",
      "confirmed",
      "assigned",
      "picked_up",
      "in_transit",
      "out_for_delivery",
      "success",
      "active",
    ].includes(status);
  }).length;

  const errorCount = rows.filter((row) =>
    ["failed", "blocked", "suspended", "error"].includes(
      String(row.status ?? row.level ?? "").toLowerCase(),
    ),
  ).length;

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Icon className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {config.title}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-1 text-xs font-semibold text-green-700 dark:bg-green-950/40 dark:text-green-300">
              <Radio className="h-3 w-3" />
              LIVE
            </span>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {config.description}
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Auto refresh: 15 seconds
            {lastUpdated ? ` · Last updated ${lastUpdated.toLocaleTimeString()}` : ""}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void load()}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
        >
          <RefreshCw className={`h-4 w-4 ${loading || refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Total records loaded</p>
          <p className="mt-2 text-3xl font-bold text-gray-900 dark:text-white">
            {rows.length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Active / In progress</p>
          <p className="mt-2 text-3xl font-bold text-blue-600">{activeCount}</p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Failed / Attention</p>
          <p className="mt-2 text-3xl font-bold text-red-600">{errorCount}</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-4 dark:border-gray-800 sm:flex-row">
          <div className="relative min-w-0 flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={`Search ${config.title.toLowerCase()}...`}
              className="w-full rounded-lg border border-gray-300 bg-white py-2 pl-9 pr-3 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-950 dark:text-white"
            />
          </div>
          <span className="self-center text-xs text-gray-500">
            Showing {filteredRows.length} records
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-gray-500">
            <RefreshCw className="h-4 w-4 animate-spin" />
            Loading live data...
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="p-12 text-center">
            <Package className="mx-auto h-9 w-9 text-gray-300" />
            <p className="mt-3 text-sm font-medium text-gray-700 dark:text-gray-300">
              No records found
            </p>
            <p className="mt-1 text-xs text-gray-500">
              No matching records are currently available.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm dark:divide-gray-800">
              <thead className="bg-gray-50 dark:bg-gray-950">
                <tr>
                  {config.columns.map((column) => (
                    <th
                      key={column.label}
                      className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500"
                    >
                      {column.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {filteredRows.map((row, index) => (
                  <tr
                    key={String(row._id ?? row.transactionId ?? row.orderNumber ?? index)}
                    className="hover:bg-gray-50 dark:hover:bg-gray-800/50"
                  >
                    {config.columns.map((column) => {
                      const value = getCell(row, column.keys);
                      const text = displayValue(value);
                      const isStatus = column.label === "Status" ||
                        column.label === "Payment" ||
                        column.label === "Account" ||
                        column.label === "Availability" ||
                        column.label === "Level";

                      return (
                        <td key={column.label} className="max-w-xs px-4 py-3 text-gray-700 dark:text-gray-300">
                          {isStatus ? (
                            <span className="inline-flex whitespace-nowrap rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-700 dark:bg-gray-800 dark:text-gray-200">
                              {text.replaceAll("_", " ")}
                            </span>
                          ) : (
                            <span className="break-words">{text}</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <p className="text-xs text-gray-400">
        Data is loaded from NOPTRIX backend APIs. Automatic refresh is polling-based; this page does not claim a WebSocket connection.
      </p>
    </main>
  );
}
