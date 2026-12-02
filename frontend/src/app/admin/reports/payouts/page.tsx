"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Download, RefreshCw, FileBarChart, Loader2 } from "lucide-react";

import { sellerPayoutsAdminApi } from "@/services/api/seller-payouts-admin.api";
import { riderPayoutsAdminApi } from "@/services/api/rider-payouts-admin.api";
import {
  AnimatedBarGraph,
  AnimatedDonutChart,
} from "@/components/admin/analytics/AnalyticsCharts";

import type {
  SellerPayout,
  SellerPayoutStatus,
} from "@/features/seller-payouts/seller-payout.types";

import type {
  RiderPayout,
  RiderPayoutStatus,
} from "@/features/rider-payouts/rider-payout.types";

type PayoutReportRow = {
  id: string;
  type: "SELLER" | "RIDER";
  recipient: string;
  reference: string;
  amount: number;
  currency: string;
  status: string;
  paymentReference: string;
  createdAt: string;
  paidAt: string;
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const payoutStatuses = ["PENDING", "APPROVED", "PAID", "CANCELLED"] as const;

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

function sellerName(payout: SellerPayout) {
  if (typeof payout.sellerId === "string") return payout.sellerId;
  return (
    payout.sellerId.businessName ||
    payout.sellerId.sellerCode ||
    payout.sellerId.email ||
    payout.sellerId._id
  );
}

function riderName(payout: RiderPayout) {
  if (typeof payout.riderId === "string") return payout.riderId;
  return (
    payout.riderId.name ||
    payout.riderId.riderCode ||
    payout.riderId.phone ||
    payout.riderId._id
  );
}

function exportCsv(rows: PayoutReportRow[]) {
  const headers = [
    "Type",
    "Recipient",
    "Order / Payout Reference",
    "Amount",
    "Currency",
    "Status",
    "Payment Reference",
    "Created At",
    "Paid At",
  ];

  const values = rows.map((row) => [
    row.type,
    row.recipient,
    row.reference,
    row.amount,
    row.currency,
    row.status,
    row.paymentReference,
    row.createdAt,
    row.paidAt,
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
  link.download = "noptrix-payout-report.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function PayoutReportsPage() {
  const [rows, setRows] = useState<PayoutReportRow[]>([]);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [status, setStatus] = useState<
    SellerPayoutStatus | RiderPayoutStatus | ""
  >("");
  const [currency, setCurrency] = useState("");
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

      const sellerRows: SellerPayout[] = [];
      const riderRows: RiderPayout[] = [];

      let sellerPage = 1;
      let riderPage = 1;
      let sellerHasNext = true;
      let riderHasNext = true;

      while (sellerHasNext && sellerPage <= 1000) {
        const result = await sellerPayoutsAdminApi.list({
          page: sellerPage,
          limit: 100,
          status,
          currency,
          ...bounds,
        });

        sellerRows.push(...result.items);
        sellerHasNext = result.pagination.hasNextPage;
        sellerPage += 1;
      }

      while (riderHasNext && riderPage <= 1000) {
        const result = await riderPayoutsAdminApi.list({
          page: riderPage,
          limit: 100,
          status,
          currency,
          ...bounds,
        });

        riderRows.push(...result.items);
        riderHasNext = result.pagination.hasNextPage;
        riderPage += 1;
      }

      const normalizedSeller: PayoutReportRow[] = sellerRows.map((payout) => ({
        id: payout._id,
        type: "SELLER",
        recipient: sellerName(payout),
        reference: payout.orderNumber,
        amount: Number(payout.netAmount || 0),
        currency: payout.currency,
        status: payout.status,
        paymentReference: payout.paymentReference || "",
        createdAt: payout.createdAt,
        paidAt: payout.paidAt || "",
      }));

      const normalizedRider: PayoutReportRow[] = riderRows.map((payout) => ({
        id: payout._id,
        type: "RIDER",
        recipient: riderName(payout),
        reference: payout._id,
        amount: Number(payout.amount || 0),
        currency: payout.currency,
        status: payout.status,
        paymentReference: payout.paymentReference || "",
        createdAt: payout.createdAt,
        paidAt: payout.paidAt || "",
      }));

      setRows(
        [...normalizedSeller, ...normalizedRider].sort(
          (a, b) =>
            new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        ),
      );
    } catch (err) {
      setRows([]);
      setError(
        err instanceof Error ? err.message : "Failed to load payout report.",
      );
    } finally {
      setLoading(false);
    }
  }, [from, to, status, currency]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const totals = useMemo(() => {
    const currencies = Array.from(
      new Set(rows.map((row) => row.currency || "BDT")),
    );

    return currencies.map((itemCurrency) => {
      const items = rows.filter(
        (row) => (row.currency || "BDT") === itemCurrency,
      );

      const sum = (filter: (row: PayoutReportRow) => boolean) =>
        items
          .filter(filter)
          .reduce((total, row) => total + Number(row.amount || 0), 0);

      return {
        currency: itemCurrency,
        count: items.length,
        total: sum(() => true),
        paid: sum((row) => row.status === "PAID"),
        pending: sum((row) => row.status === "PENDING"),
        approved: sum((row) => row.status === "APPROVED"),
        cancelled: sum((row) => row.status === "CANCELLED"),
      };
    });
  }, [rows]);

  const sellerCount = rows.filter((row) => row.type === "SELLER").length;
  const riderCount = rows.filter((row) => row.type === "RIDER").length;

  const statusBreakdown = useMemo(
    () =>
      payoutStatuses.map((item) => ({
        status: item,
        sellerCount: rows.filter(
          (row) => row.type === "SELLER" && row.status === item,
        ).length,
        riderCount: rows.filter(
          (row) => row.type === "RIDER" && row.status === item,
        ).length,
      })),
    [rows],
  );

  return (
    <main className="space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <FileBarChart className="h-7 w-7 text-blue-600" />
          <div>
            <h1 className="text-2xl font-bold">Payout Reports</h1>
            <p className="text-sm text-gray-500">
              Combined Seller and Rider payout settlement report.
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
          <span>Payout created from</span>
          <input
            type="date"
            value={from}
            max={to || undefined}
            onChange={(e) => setFrom(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Payout created to</span>
          <input
            type="date"
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="space-y-1 text-sm">
          <span>Payout status</span>
          <select
            value={status}
            onChange={(e) =>
              setStatus(
                e.target.value as SellerPayoutStatus | RiderPayoutStatus | "",
              )
            }
            className={inputClass}
          >
            <option value="">All statuses</option>
            {payoutStatuses.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>

        <label className="space-y-1 text-sm">
          <span>Currency</span>
          <input
            value={currency}
            onChange={(e) => setCurrency(e.target.value.toUpperCase())}
            maxLength={3}
            placeholder="All currencies"
            className={inputClass}
          />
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
          <p className="text-sm text-gray-500">Total payout records</p>
          <p className="mt-2 text-2xl font-bold">
            {rows.length.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border p-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">Seller payout records</p>
          <p className="mt-2 text-2xl font-bold">
            {sellerCount.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border p-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">Rider payout records</p>
          <p className="mt-2 text-2xl font-bold">
            {riderCount.toLocaleString()}
          </p>
        </div>
        <div className="rounded-xl border p-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">Paid records</p>
          <p className="mt-2 text-2xl font-bold">
            {rows
              .filter((row) => row.status === "PAID")
              .length.toLocaleString()}
          </p>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {totals.map((item) => (
          <div
            key={item.currency}
            className="rounded-xl border p-4 dark:border-gray-800"
          >
            <h2 className="font-semibold">{item.currency} Summary</h2>
            <p className="mt-2 text-2xl font-bold">
              {money(item.total, item.currency)}
            </p>
            <p className="text-xs text-gray-500">
              Total payout amount · {item.count} records
            </p>
            <div className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Paid</span>
                <strong>{money(item.paid, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Pending</span>
                <strong>{money(item.pending, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Approved</span>
                <strong>{money(item.approved, item.currency)}</strong>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Cancelled</span>
                <strong>{money(item.cancelled, item.currency)}</strong>
              </div>
            </div>
          </div>
        ))}
      </section>

      <section className="grid gap-4 xl:grid-cols-2">
        <AnimatedDonutChart
          title="Payout Status Distribution"
          description="Seller and rider payout records by current status"
          data={payoutStatuses.map((item) => ({
            label: item,
            value: rows.filter((row) => row.status === item).length,
          }))}
        />

        <AnimatedBarGraph
          title="Seller vs Rider Payout Records"
          description="Record counts from currently loaded payout data"
          data={[
            { label: "Seller", value: sellerCount },
            { label: "Rider", value: riderCount },
          ]}
        />
      </section>

      <section className="overflow-hidden rounded-xl border dark:border-gray-800">
        <div className="border-b p-4 dark:border-gray-800">
          <h2 className="font-semibold">Payout Status Breakdown</h2>
        </div>
        <div className="overflow-x-auto">
          <DataTable
            data={statusBreakdown}
            getRowKey={(item, rowIndex) => String(item.status ?? rowIndex)}
            className="min-w-[500px]"
            columns={[
              {
                key: "column-1",
                header: "Status",
                className: "p-3",
                headerClassName: "p-3",
                cell: (item, rowIndex) => <div>{item.status}</div>,
              },
              {
                key: "column-2",
                header: "Seller payouts",
                className: "p-3",
                headerClassName: "p-3",
                cell: (item, rowIndex) => <div>{item.sellerCount}</div>,
              },
              {
                key: "column-3",
                header: "Rider payouts",
                className: "p-3",
                headerClassName: "p-3",
                cell: (item, rowIndex) => <div>{item.riderCount}</div>,
              },
            ]}
          />
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border dark:border-gray-800">
        <div className="flex items-center justify-between border-b p-4 dark:border-gray-800">
          <h2 className="font-semibold">Payout Records</h2>
          <span className="text-sm text-gray-500">{rows.length} records</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-gray-500">
            <Loader2 className="mx-auto mb-2 animate-spin" />
            Loading payout report...
          </div>
        ) : rows.length === 0 ? (
          <p className="p-10 text-center text-sm text-gray-500">
            No payout records found for these filters.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              data={rows}
              getRowKey={(row, rowIndex) => `${row.type}-${row.id || rowIndex}`}
              className="min-w-[1100px]"
              columns={[
                {
                  key: "column-1",
                  header: "Type",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.type}</div>,
                },
                {
                  key: "column-2",
                  header: "Recipient",
                  className: "p-3 font-medium",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.recipient}</div>,
                },
                {
                  key: "column-3",
                  header: "Order / Payout",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.reference}</div>,
                },
                {
                  key: "column-4",
                  header: "Net payout",
                  className: "p-3 whitespace-nowrap",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>{money(row.amount, row.currency)}</div>
                  ),
                },
                {
                  key: "column-5",
                  header: "Status",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => <div>{row.status}</div>,
                },
                {
                  key: "column-6",
                  header: "Payment reference",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>{row.paymentReference || "—"}</div>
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
                {
                  key: "column-8",
                  header: "Paid at",
                  className: "p-3 whitespace-nowrap text-gray-500",
                  headerClassName: "p-3",
                  cell: (row, rowIndex) => (
                    <div>
                      {row.paidAt ? new Date(row.paidAt).toLocaleString() : "—"}
                    </div>
                  ),
                },
              ]}
            />
          </div>
        )}
      </section>

      <p className="text-xs text-gray-500">
        Seller payout amounts use netAmount after commission. Rider payout
        amounts use the payout amount. Date filters use payout creation date.
      </p>
    </main>
  );
}
