"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import { transactionsAdminApi } from "@/services/api/transactions-admin.api";
import { DataTable } from "@/components/tables";
import {
  TRANSACTION_STATUSES,
  type AdminTransaction,
  type TransactionFilters,
  type TransactionType,
} from "@/features/transactions/transaction.types";

const REFUND_TYPES: TransactionType[] = [
  "REFUND_REQUESTED",
  "REFUND_SUCCEEDED",
  "REFUND_FAILED",
];

const initialFilters: TransactionFilters = {
  page: 1,
  limit: 20,
  types: REFUND_TYPES,
  type: "",
  status: "",
  orderId: "",
  paymentId: "",
  provider: "",
  from: "",
  to: "",
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white";

function errorMessage(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    return response?.data?.message || "Unable to load refund transactions.";
  }
  return error instanceof Error
    ? error.message
    : "Unable to load refund transactions.";
}

function money(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en", {
      style: "currency",
      currency: currency || "BDT",
      minimumFractionDigits: 2,
    }).format(Number(amount || 0));
  } catch {
    return `${currency || "BDT"} ${Number(amount || 0).toFixed(2)}`;
  }
}

function date(value: string): string {
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "—" : parsed.toLocaleString();
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    created: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    pending:
      "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300",
    processing: "bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300",
    success:
      "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300",
    failed: "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300",
    refunded:
      "bg-purple-100 text-purple-700 dark:bg-purple-950 dark:text-purple-300",
    partially_refunded:
      "bg-orange-100 text-orange-700 dark:bg-orange-950 dark:text-orange-300",
    cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
    expired: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  };

  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${styles[status] || styles.created}`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

function isoDate(value: string): string {
  if (!value) return "";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString();
}

export default function AdminRefundTransactionsPage() {
  const [items, setItems] = useState<AdminTransaction[]>([]);
  const [filters, setFilters] = useState<TransactionFilters>(initialFilters);
  const [draft, setDraft] = useState<TransactionFilters>(initialFilters);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 20,
    total: 0,
    pages: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await transactionsAdminApi.list(filters);
      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setItems([]);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    void load();
  }, [load]);

  const applyFilters = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFilters({
      ...draft,
      page: 1,
      types: REFUND_TYPES,
      from: isoDate(draft.from || ""),
      to: isoDate(draft.to || ""),
    });
  };

  const resetFilters = () => {
    setDraft(initialFilters);
    setFilters(initialFilters);
  };

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <RotateCcw className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Refund Transactions
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Read-only financial history of requested, successful and failed
            refunds. Refund approval and execution are managed in Central
            Refunds.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium disabled:opacity-50 dark:border-gray-700"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Matching refund transactions</p>
          <p className="mt-2 text-2xl font-bold">
            {pagination.total.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Current page</p>
          <p className="mt-2 text-2xl font-bold">
            {pagination.pages
              ? `${pagination.page} / ${pagination.pages}`
              : "0 / 0"}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Records per page</p>
          <p className="mt-2 text-2xl font-bold">{pagination.limit}</p>
        </div>
      </section>

      <section className="rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <form onSubmit={applyFilters} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <label className="space-y-1 text-sm">
              <span className="block font-medium">Refund event</span>
              <select
                value={draft.type || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    type: event.target.value as TransactionFilters["type"],
                  }))
                }
                className={inputClass}
              >
                <option value="">All refund events</option>
                <option value="REFUND_REQUESTED">Refund requested</option>
                <option value="REFUND_SUCCEEDED">Refund succeeded</option>
                <option value="REFUND_FAILED">Refund failed</option>
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">Payment status</span>
              <select
                value={draft.status || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    status: event.target.value as TransactionFilters["status"],
                  }))
                }
                className={inputClass}
              >
                <option value="">All statuses</option>
                {TRANSACTION_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {status.replaceAll("_", " ")}
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">Provider</span>
              <input
                value={draft.provider || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    provider: event.target.value,
                  }))
                }
                placeholder="e.g. sslcommerz"
                className={inputClass}
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">Order ID</span>
              <input
                value={draft.orderId || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    orderId: event.target.value,
                  }))
                }
                placeholder="MongoDB ObjectId"
                className={inputClass}
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">Payment ID</span>
              <input
                value={draft.paymentId || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    paymentId: event.target.value,
                  }))
                }
                placeholder="MongoDB ObjectId"
                className={inputClass}
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">From</span>
              <input
                type="datetime-local"
                value={draft.from || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    from: event.target.value,
                  }))
                }
                className={inputClass}
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="block font-medium">To</span>
              <input
                type="datetime-local"
                value={draft.to || ""}
                onChange={(event) =>
                  setDraft((current) => ({
                    ...current,
                    to: event.target.value,
                  }))
                }
                className={inputClass}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Search size={16} /> Apply filters
            </button>
            <button
              type="button"
              onClick={resetFilters}
              className="inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-medium dark:border-gray-700"
            >
              <X size={16} /> Clear filters
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
        >
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b px-4 py-3 dark:border-gray-800">
          <h2 className="font-semibold">Refund transaction records</h2>
          <span className="text-xs text-gray-500">{items.length} shown</span>
        </div>

        {loading ? (
          <p className="p-10 text-center text-sm text-gray-500">
            Loading refund transactions...
          </p>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">
            No refund transactions found for the selected filters.
          </p>
        ) : (
          <DataTable
            data={items}
            getRowKey={(item, index) =>
              String(
                ("_id" in item ? item._id : undefined) ??
                  ("id" in item ? item.id : undefined) ??
                  index,
              )
            }
            columns={[
              {
                key: "transaction",
                header: "Transaction ID",
                cell: (item: AdminTransaction) => (
                  <span className="font-medium">{item.transactionId}</span>
                ),
              },
              {
                key: "order",
                header: "Order ID",
                cell: (item: AdminTransaction) => (
                  <span className="font-mono text-xs">{item.orderId}</span>
                ),
              },
              {
                key: "payment",
                header: "Payment ID",
                cell: (item: AdminTransaction) => (
                  <span className="font-mono text-xs">{item.paymentId}</span>
                ),
              },
              {
                key: "event",
                header: "Refund event",
                cell: (item: AdminTransaction) => (
                  <span className="text-xs font-semibold">
                    {item.type.replaceAll("_", " ")}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Payment status",
                cell: (item: AdminTransaction) => (
                  <StatusBadge status={item.status} />
                ),
              },
              {
                key: "amount",
                header: "Amount",
                cell: (item: AdminTransaction) => (
                  <span className="font-semibold">
                    {money(item.amount, item.currency)}
                  </span>
                ),
              },
              {
                key: "provider",
                header: "Provider",
                cell: (item: AdminTransaction) => item.provider || "—",
              },
              {
                key: "created",
                header: "Created",
                cell: (item: AdminTransaction) => (
                  <span className="whitespace-nowrap">
                    {date(item.createdAt)}
                  </span>
                ),
              },
            ]}
          />
        )}

        <div className="flex flex-col gap-3 border-t px-4 py-3 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-500">
            Page {pagination.page} of {pagination.pages || 1} ·{" "}
            {pagination.total.toLocaleString()} total
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                setFilters((current) => ({
                  ...current,
                  page: Math.max(1, current.page - 1),
                }))
              }
              disabled={loading || pagination.page <= 1}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40 dark:border-gray-700"
            >
              <ChevronLeft size={16} /> Previous
            </button>
            <button
              type="button"
              onClick={() =>
                setFilters((current) => ({
                  ...current,
                  page: current.page + 1,
                }))
              }
              disabled={loading || pagination.page >= pagination.pages}
              className="inline-flex items-center gap-1 rounded-lg border px-3 py-2 text-sm disabled:opacity-40 dark:border-gray-700"
            >
              Next <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
