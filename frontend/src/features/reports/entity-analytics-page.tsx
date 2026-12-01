"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Download,
  RefreshCw,
  Users,
  Package,
  Store,
  TrendingUp,
  BarChart3,
} from "lucide-react";

import { customersApi } from "@/services/api/customers.api";
import { productsAdminApi } from "@/services/api/products-admin.api";
import { sellersApi } from "@/services/api/sellers.api";

type ReportKind = "customers" | "products" | "sellers";

interface ReportRow {
  id: string;
  name: string;
  status: string;
  createdAt: string;
  detail: string;
  value: number;
  secondary: string;
}

interface ReportSummary {
  total: number;
  active: number;
  inactive: number;
  pending: number;
  extra: number;
  extraLabel: string;
}

const PAGE_SIZE = 100;
const MAX_PAGES = 1000;

const inputClass =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value || 0);
}

function formatDate(value: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString();
}

function currency(value: number, code = "BDT") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: code,
      maximumFractionDigits: 2,
    }).format(value || 0);
  } catch {
    return `${code} ${Number(value || 0).toFixed(2)}`;
  }
}

function escapeCsv(value: unknown) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function downloadCsv(kind: ReportKind, rows: ReportRow[]) {
  const headers = [
    "Name",
    "Status",
    "Created At",
    "Details",
    "Value",
    "Secondary",
  ];

  const csv = [
    headers,
    ...rows.map((row) => [
      row.name,
      row.status,
      row.createdAt,
      row.detail,
      row.value,
      row.secondary,
    ]),
  ]
    .map((line) => line.map(escapeCsv).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `noptrix-${kind}-analytics.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

function dateRange(from: string, to: string) {
  const start = from ? new Date(`${from}T00:00:00`).getTime() : 0;
  const end = to
    ? new Date(`${to}T23:59:59.999`).getTime()
    : Number.MAX_SAFE_INTEGER;

  return { start, end };
}

async function loadCustomers(): Promise<ReportRow[]> {
  const all: ReportRow[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const result = await customersApi.getAll({
      page,
      limit: PAGE_SIZE,
    });

    all.push(
      ...result.items.map((customer) => ({
        id: customer.id,
        name: customer.name || "Unknown customer",
        status: customer.status,
        createdAt: customer.createdAt,
        detail: customer.email || customer.phone || "No contact details",
        value: Number(customer.totalOrders || 0),
        secondary: `${Number(customer.totalOrders || 0)} orders`,
      })),
    );

    hasNext = result.pagination.hasNextPage;
    page += 1;
  }

  return all;
}

async function loadProducts(): Promise<ReportRow[]> {
  const all: ReportRow[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const result = await productsAdminApi.list({
      page,
      limit: PAGE_SIZE,
      sortBy: "createdAt",
      sortOrder: "desc",
    });

    all.push(
      ...result.items.map((product) => ({
        id: product._id,
        name: product.name,
        status: product.status,
        createdAt: product.createdAt || "",
        detail:
          typeof product.categoryId === "object"
            ? product.categoryId.name
            : "Unassigned category",
        value: Number(product.price || 0),
        secondary: `${Number(product.stockQuantity || 0)} units`,
      })),
    );

    hasNext = result.pagination.hasNextPage;
    page += 1;
  }

  return all;
}

async function loadSellers(): Promise<ReportRow[]> {
  const all: ReportRow[] = [];
  let page = 1;
  let hasNext = true;

  while (hasNext && page <= MAX_PAGES) {
    const result = await sellersApi.list({
      page,
      limit: PAGE_SIZE,
    });

    all.push(
      ...result.sellers.map((seller) => ({
        id: seller._id,
        name: seller.businessName || seller.legalName || "Unknown seller",
        status: seller.status,
        createdAt: seller.createdAt || "",
        detail: seller.email,
        value: Number(seller.commissionRate || 0),
        secondary: `${seller.type} · ${Number(seller.commissionRate || 0)}% commission`,
      })),
    );

    hasNext = result.pagination.hasNextPage;
    page += 1;
  }

  return all;
}

function statusClass(status: string) {
  switch (status.toUpperCase()) {
    case "ACTIVE":
      return "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300";
    case "PENDING":
    case "DRAFT":
      return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300";
    case "SUSPENDED":
    case "BLOCKED":
    case "INACTIVE":
    case "ARCHIVED":
      return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300";
    default:
      return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
}

export default function EntityAnalyticsPage({
  kind,
}: {
  kind: ReportKind;
}) {
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [capped, setCapped] = useState(false);

  const title = {
    customers: "Customer Analytics",
    products: "Product Analytics",
    sellers: "Seller Analytics",
  }[kind];

  const description = {
    customers: "Customer growth, account status and repeat purchase overview.",
    products: "Product catalogue, pricing, stock and publication overview.",
    sellers: "Seller accounts, business types and commission overview.",
  }[kind];

  const Icon = {
    customers: Users,
    products: Package,
    sellers: Store,
  }[kind];

  const load = useCallback(async () => {
    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      setRows([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setCapped(false);

    try {
      let data: ReportRow[] = [];

      if (kind === "customers") data = await loadCustomers();
      if (kind === "products") data = await loadProducts();
      if (kind === "sellers") data = await loadSellers();

      setRows(data);

      if (data.length >= PAGE_SIZE * MAX_PAGES) {
        setCapped(true);
      }
    } catch (err) {
      setRows([]);
      setError(
        err instanceof Error
          ? err.message
          : `Failed to load ${kind} analytics.`,
      );
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const bounds = dateRange(from, to);
    const query = search.trim().toLowerCase();

    return rows.filter((row) => {
      const timestamp = row.createdAt
        ? new Date(row.createdAt).getTime()
        : 0;

      if (from && timestamp < bounds.start) return false;
      if (to && timestamp > bounds.end) return false;
      if (status && row.status !== status) return false;

      if (
        query &&
        !`${row.name} ${row.detail} ${row.secondary} ${row.status}`
          .toLowerCase()
          .includes(query)
      ) {
        return false;
      }

      return true;
    });
  }, [rows, from, to, search, status]);

  const summary = useMemo<ReportSummary>(() => {
    const count = (value: string) =>
      filtered.filter((row) => row.status === value).length;

    if (kind === "customers") {
      return {
        total: filtered.length,
        active: count("ACTIVE"),
        inactive: count("INACTIVE") + count("BLOCKED"),
        pending: count("SUSPENDED"),
        extra: filtered.filter((row) => row.value > 1).length,
        extraLabel: "Repeat buyers",
      };
    }

    if (kind === "products") {
      return {
        total: filtered.length,
        active: count("ACTIVE"),
        inactive: count("INACTIVE") + count("ARCHIVED"),
        pending: count("DRAFT"),
        extra: filtered.filter(
          (row) => Number(row.secondary.split(" ")[0]) <= 5,
        ).length,
        extraLabel: "Low stock (≤ 5 units)",
      };
    }

    return {
      total: filtered.length,
      active: count("ACTIVE"),
      inactive: count("INACTIVE") + count("SUSPENDED") + count("REJECTED"),
      pending: count("PENDING"),
      extra: filtered.filter((row) => row.detail.includes("@")).length,
      extraLabel: "With email address",
    };
  }, [filtered, kind]);

  const breakdown = useMemo(() => {
    const counts = new Map<string, number>();

    for (const row of filtered) {
      const key =
        kind === "products" ? row.detail : row.status;
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
  }, [filtered, kind]);

  const trend = useMemo(() => {
    const buckets = new Map<string, number>();

    for (const row of filtered) {
      if (!row.createdAt) continue;
      const date = new Date(row.createdAt);
      if (Number.isNaN(date.getTime())) continue;

      const key = `${date.getFullYear()}-${String(
        date.getMonth() + 1,
      ).padStart(2, "0")}`;

      buckets.set(key, (buckets.get(key) || 0) + 1);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12);
  }, [filtered]);

  const maxTrend = Math.max(1, ...trend.map(([, value]) => value));

  const statuses = Array.from(new Set(rows.map((row) => row.status))).sort();

  return (
    <main className="space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-100 p-3 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300">
            <Icon className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              {title}
            </h1>
            <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
              {description}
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
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => downloadCsv(kind, filtered)}
            disabled={loading || filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {capped && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-300">
          Report reached the 100,000-record loading limit. Results may be incomplete.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        {[
          { label: "Total Records", value: summary.total, icon: BarChart3 },
          { label: "Active", value: summary.active, icon: TrendingUp },
          { label: "Inactive / Closed", value: summary.inactive, icon: Users },
          { label: "Pending / Draft", value: summary.pending, icon: Package },
          { label: summary.extraLabel, value: summary.extra, icon: Store },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-center justify-between text-sm text-gray-500 dark:text-gray-400">
              {item.label}
              <item.icon className="h-4 w-4" />
            </div>
            <div className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
              {loading ? "—" : formatNumber(item.value)}
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Filters
          </h2>
          <button
            type="button"
            onClick={() => {
              setFrom("");
              setTo("");
              setSearch("");
              setStatus("");
            }}
            className="text-sm text-blue-600 hover:underline"
          >
            Clear filters
          </button>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <label className="space-y-1 text-xs text-gray-500">
            From date
            <input
              type="date"
              value={from}
              onChange={(event) => setFrom(event.target.value)}
              className={`block w-full ${inputClass}`}
            />
          </label>
          <label className="space-y-1 text-xs text-gray-500">
            To date
            <input
              type="date"
              value={to}
              onChange={(event) => setTo(event.target.value)}
              className={`block w-full ${inputClass}`}
            />
          </label>
          <label className="space-y-1 text-xs text-gray-500">
            Status
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value)}
              className={`block w-full ${inputClass}`}
            >
              <option value="">All statuses</option>
              {statuses.map((value) => (
                <option key={value} value={value}>
                  {value}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1 text-xs text-gray-500">
            Search
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search records..."
              className={`block w-full ${inputClass}`}
            />
          </label>
        </div>
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
            {kind === "products" ? "Category Breakdown" : "Status Breakdown"}
          </h2>
          {loading ? (
            <p className="text-sm text-gray-500">Loading breakdown...</p>
          ) : breakdown.length === 0 ? (
            <p className="text-sm text-gray-500">No data available.</p>
          ) : (
            <div className="space-y-3">
              {breakdown.slice(0, 10).map((item) => {
                const percent = filtered.length
                  ? (item.count / filtered.length) * 100
                  : 0;

                return (
                  <div key={item.label}>
                    <div className="mb-1 flex justify-between gap-3 text-sm">
                      <span className="truncate text-gray-700 dark:text-gray-300">
                        {item.label}
                      </span>
                      <span className="font-medium text-gray-900 dark:text-white">
                        {formatNumber(item.count)}
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-blue-600"
                        style={{ width: `${percent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
            Monthly Registration / Creation Trend
          </h2>
          {loading ? (
            <p className="text-sm text-gray-500">Loading trend...</p>
          ) : trend.length === 0 ? (
            <p className="text-sm text-gray-500">No date data available.</p>
          ) : (
            <div className="space-y-3">
              {trend.map(([month, count]) => (
                <div key={month}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-400">
                      {month}
                    </span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatNumber(count)}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-full rounded-full bg-indigo-500"
                      style={{ width: `${(count / maxTrend) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {kind === "products" && (
        <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
          Product price and stock quantities are shown as catalogue data. This report does not calculate actual sales, inventory valuation, or profit.
        </section>
      )}

      {kind === "sellers" && (
        <section className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-800 dark:border-blue-900 dark:bg-blue-950/20 dark:text-blue-300">
          Commission percentages are seller configuration values, not realized commission revenue or payout totals.
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 p-4 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Records
          </h2>
          <span className="text-sm text-gray-500">
            {loading ? "Loading..." : `${filtered.length} records`}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800/60">
              <tr>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Details</th>
                <th className="px-4 py-3">Metric</th>
                <th className="px-4 py-3">Created</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    Loading report...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-gray-500">
                    No records found.
                  </td>
                </tr>
              ) : (
                filtered.slice(0, 500).map((row) => (
                  <tr key={row.id}>
                    <td className="px-4 py-3 font-medium text-gray-900 dark:text-white">
                      {row.name}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2 py-1 text-xs font-medium ${statusClass(row.status)}`}>
                        {row.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {row.detail}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {kind === "customers"
                        ? row.secondary
                        : kind === "products"
                          ? currency(row.value)
                          : row.secondary}
                    </td>
                    <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                      {formatDate(row.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {!loading && filtered.length > 500 && (
          <div className="border-t border-gray-200 p-3 text-center text-xs text-gray-500 dark:border-gray-800">
            Showing first 500 records. Export CSV to get all filtered records.
          </div>
        )}
      </section>
    </main>
  );
}
