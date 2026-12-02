"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, FileBarChart, Loader2 } from "lucide-react";

import { paymentsAdminApi } from "@/services/api/payments-admin.api";
import { AnimatedDonutChart } from "@/components/admin/analytics/AnalyticsCharts";
import type {
  AdminPayment,
  PaymentStatus,
  PaymentMethod,
} from "@/features/payments/payment.types";

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const statuses: PaymentStatus[] = [
  "created",
  "pending",
  "processing",
  "success",
  "failed",
  "cancelled",
  "refunded",
  "partially_refunded",
  "expired",
];

function dateBounds(from: string, to: string) {
  return {
    from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
    to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
  };
}

function money(value: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "BDT",
    }).format(value || 0);
  } catch {
    return `${currency || "BDT"} ${(value || 0).toFixed(2)}`;
  }
}

function exportCsv(rows: AdminPayment[]) {
  const headers = [
    "Transaction ID",
    "Reference ID",
    "Order ID",
    "Amount",
    "Currency",
    "Method",
    "Provider",
    "Status",
    "Created At",
    "Paid At",
  ];

  const values = rows.map((p) => [
    p.transactionId,
    p.referenceId,
    p.orderId,
    p.amount,
    p.currency,
    p.method,
    p.provider,
    p.status,
    p.createdAt,
    p.paidAt || "",
  ]);

  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [headers, ...values]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "noptrix-payment-report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function PaymentReportsPage() {
  const [rows, setRows] = useState<AdminPayment[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<PaymentStatus | "">("");
  const [method, setMethod] = useState<PaymentMethod | "">("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      setRows([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const bounds = dateBounds(from, to);
      const all: AdminPayment[] = [];
      let page = 1;
      let hasNextPage = true;

      while (hasNextPage && page <= 1000) {
        const result = await paymentsAdminApi.list({
          page,
          limit: 100,
          sort: "newest",
          status,
          method,
          ...bounds,
        });

        all.push(...result.items);
        hasNextPage = result.pagination.hasNextPage;
        page += 1;
      }

      setRows(all);
    } catch (err) {
      setRows([]);
      setError(
        err instanceof Error ? err.message : "Failed to load payment report.",
      );
    } finally {
      setLoading(false);
    }
  }, [from, to, status, method]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const totals = useMemo(() => {
    const currencies = Array.from(
      new Set(rows.map((row) => row.currency || "BDT")),
    );

    return currencies.map((currency) => {
      const items = rows.filter((row) => (row.currency || "BDT") === currency);

      const sum = (filter: (row: AdminPayment) => boolean) =>
        items
          .filter(filter)
          .reduce((total, row) => total + Number(row.amount || 0), 0);

      return {
        currency,
        count: items.length,
        total: sum(() => true),
        successful: sum((row) => row.status === "success"),
        failed: sum((row) => row.status === "failed"),
        refunded: sum(
          (row) =>
            row.status === "refunded" || row.status === "partially_refunded",
        ),
      };
    });
  }, [rows]);

  const statusCounts = useMemo(
    () =>
      statuses.map((item) => ({
        status: item,
        count: rows.filter((row) => row.status === item).length,
        amount: rows
          .filter((row) => row.status === item)
          .reduce((sum, row) => sum + Number(row.amount || 0), 0),
      })),
    [rows],
  );

  return (
    <main className="space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileBarChart className="h-7 w-7 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold">Payment Reports</h1>
            <p className="text-sm text-gray-500">
              Customer payment transaction and settlement overview.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportCsv(rows)}
            disabled={loading || rows.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white disabled:opacity-40"
          >
            <Download size={16} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      <section className="grid gap-3 rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900 md:grid-cols-4">
        <label className="space-y-1 text-sm">
          <span>From date</span>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>To date</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Payment status</span>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as PaymentStatus | "")}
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

        <label className="space-y-1 text-sm">
          <span>Payment method</span>
          <select
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod | "")}
            className={inputClass}
          >
            <option value="">All methods</option>
            <option value="online">Online</option>
            <option value="cod">Cash on delivery</option>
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

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border p-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">Total transactions</p>
          <p className="mt-2 text-2xl font-bold">
            {rows.length.toLocaleString()}
          </p>
        </div>

        {totals.map((item) => (
          <div
            key={item.currency}
            className="rounded-xl border p-4 dark:border-gray-800"
          >
            <p className="text-sm text-gray-500">
              Total amount · {item.currency}
            </p>
            <p className="mt-2 text-2xl font-bold">
              {money(item.total, item.currency)}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              {item.count} transactions
            </p>
          </div>
        ))}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {totals.map((item) => (
          <div
            key={item.currency}
            className="rounded-xl border p-4 dark:border-gray-800"
          >
            <h2 className="font-semibold">{item.currency} Summary</h2>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Successful</span>
                <strong>{money(item.successful, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Failed</span>
                <strong>{money(item.failed, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Refunded</span>
                <strong>{money(item.refunded, item.currency)}</strong>
              </div>
            </div>
          </div>
        ))}
      </section>

      <AnimatedDonutChart
        title="Payment Status Distribution"
        description="Transaction counts from currently loaded and filtered payments"
        data={statusCounts.map((item) => ({
          label: item.status.replaceAll("_", " "),
          value: item.count,
        }))}
      />

      <section className="overflow-hidden rounded-xl border dark:border-gray-800">
        <div className="border-b p-4 dark:border-gray-800">
          <h2 className="font-semibold">Payment Status Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <DataTable
            data={statusCounts}
            getRowKey={(item, rowIndex) => String(item.status ?? rowIndex)}
            className="min-w-[500px]"
            columns={[
              {
                key: "column-1",
                header: "Status",
                className: "p-3 capitalize",
                headerClassName: "p-3",
                cell: (item, rowIndex) => (
                  <div>{item.status.replaceAll("_", " ")}</div>
                ),
              },
              {
                key: "column-2",
                header: "Transactions",
                className: "p-3",
                headerClassName: "p-3",
                cell: (item, rowIndex) => <div>{item.count}</div>,
              },
              {
                key: "column-3",
                header: "Amount",
                className: "p-3",
                headerClassName: "p-3",
                cell: (item, rowIndex) => (
                  <div>
                    {item.amount.toLocaleString(undefined, {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}
                    <span className="ml-1 text-xs text-gray-500">
                      (mixed currencies, if applicable)
                    </span>
                  </div>
                ),
              },
            ]}
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border dark:border-gray-800">
        <div className="flex items-center justify-between border-b p-4 dark:border-gray-800">
          <h2 className="font-semibold">Payment Records</h2>
          <span className="text-sm text-gray-500">{rows.length} records</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <Loader2 className="mx-auto mb-2 animate-spin" />
            Loading payment report...
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">
            No payment records found for these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              data={rows}
              getRowKey={(row, rowIndex) =>
                String(row._id ?? row.transactionId ?? rowIndex)
              }
              className="min-w-[1000px]"
              columns={[
                {
                  key: "column-1",
                  header: "Transaction",
                  className: "p-3 font-medium",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.transactionId}</div>,
                },
                {
                  key: "column-2",
                  header: "Order",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.orderId}</div>,
                },
                {
                  key: "column-3",
                  header: "Amount",
                  className: "p-3 whitespace-nowrap",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>{money(row.amount, row.currency)}</div>
                  ),
                },
                {
                  key: "column-4",
                  header: "Method",
                  className: "p-3 capitalize",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.method}</div>,
                },
                {
                  key: "column-5",
                  header: "Provider",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.provider}</div>,
                },
                {
                  key: "column-6",
                  header: "Status",
                  className: "p-3 capitalize",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>{row.status.replaceAll("_", " ")}</div>
                  ),
                },
                {
                  key: "column-7",
                  header: "Created",
                  className: "p-3 whitespace-nowrap text-gray-500",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>{new Date(row.createdAt).toLocaleString()}</div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </section>
    </main>
  );
}
