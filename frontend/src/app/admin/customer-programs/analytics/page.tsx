"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "@/services/api/client";
import {
  BarChart3,
  Award,
  Coins,
  TrendingUp,
  TrendingDown,
  Users,
  RefreshCw,
  Loader2,
  CircleAlert,
  CheckCircle2,
  Activity,
  Target,
  Gift,
} from "lucide-react";

type TransactionStat = {
  count: number;
  points: number;
};

type Summary = {
  totalAccounts: number;
  outstandingPoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  transactions: Record<string, TransactionStat>;
};

type LoyaltyProgram = {
  name: string;
  description: string;
  enabled: boolean;
  pointsPerCurrencyUnit: number;
  minimumOrderAmount: number;
  pointsExpiryDays: number | null;
  eligiblePaymentStatuses: string[];
  eligibleOrderStatuses: string[];
  tiers: Array<{
    key: string;
    name: string;
    minLifetimePoints: number;
    earningMultiplier: number;
    active: boolean;
  }>;
};

function unwrap<T>(response: unknown): T {
  let value = (response as { data?: unknown })?.data;

  for (let i = 0; i < 3; i++) {
    if (
      value &&
      typeof value === "object" &&
      "data" in value &&
      (value as { data?: unknown }).data !== undefined
    ) {
      value = (value as { data: unknown }).data;
    } else {
      break;
    }
  }

  return value as T;
}

function formatNumber(value?: number) {
  return new Intl.NumberFormat().format(Number(value || 0));
}

function formatPercent(value: number) {
  return `${value.toFixed(1)}%`;
}

function getError(error: unknown) {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    e.response?.data?.message ||
    e.message ||
    "Unable to load program analytics."
  );
}

const TRANSACTION_META: Record<
  string,
  { label: string; description: string }
> = {
  EARN: {
    label: "Points Earned",
    description: "Points credited from eligible activity",
  },
  REDEEM: {
    label: "Points Redeemed",
    description: "Points used by customers",
  },
  REFUND: {
    label: "Points Refunded",
    description: "Points returned after refunds",
  },
  ADJUSTMENT: {
    label: "Admin Adjustments",
    description: "Manual credits and deductions",
  },
  EXPIRED: {
    label: "Points Expired",
    description: "Points removed after expiry",
  },
};

export default function ProgramAnalyticsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [program, setProgram] = useState<LoyaltyProgram | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  const loadAnalytics = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const [summaryResponse, programResponse] = await Promise.all([
        apiClient.get("/reward-points/admin/summary"),
        apiClient.get("/loyalty/admin/program"),
      ]);

      setSummary(unwrap<Summary>(summaryResponse));
      setProgram(unwrap<LoyaltyProgram>(programResponse));
      setLastUpdated(new Date());
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  const transactions = summary?.transactions || {};

  const transactionRows = useMemo(() => {
    const keys = ["EARN", "REDEEM", "REFUND", "ADJUSTMENT", "EXPIRED"];

    return keys.map((key) => ({
      key,
      label: TRANSACTION_META[key].label,
      description: TRANSACTION_META[key].description,
      count: transactions[key]?.count || 0,
      points: transactions[key]?.points || 0,
    }));
  }, [transactions]);

  const totalTransactions = transactionRows.reduce(
    (sum, item) => sum + item.count,
    0,
  );

  const totalTransactionPoints = transactionRows.reduce(
    (sum, item) => sum + item.points,
    0,
  );

  const earnedTransactions = transactions.EARN?.count || 0;
  const redeemedTransactions = transactions.REDEEM?.count || 0;
  const earnedPoints = summary?.lifetimeEarned || 0;
  const redeemedPoints = summary?.lifetimeRedeemed || 0;

  const redemptionRate =
    earnedPoints > 0 ? (redeemedPoints / earnedPoints) * 100 : 0;

  const averageEarned =
    earnedTransactions > 0 ? earnedPoints / earnedTransactions : 0;

  const averageRedeemed =
    redeemedTransactions > 0 ? redeemedPoints / redeemedTransactions : 0;

  const maxTransactionCount = Math.max(
    1,
    ...transactionRows.map((item) => item.count),
  );

  const maxTransactionPoints = Math.max(
    1,
    ...transactionRows.map((item) => item.points),
  );

  const activeTiers = (program?.tiers || []).filter((tier) => tier.active);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <BarChart3 size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Program Analytics
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Loyalty program performance and reward points overview.
            </p>
          </div>
        </div>

        <button
          onClick={() => void loadAnalytics(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh Analytics
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button
            onClick={() => setError("")}
            className="ml-auto font-semibold"
          >
            Dismiss
          </button>
        </div>
      )}

      {lastUpdated && !error && (
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <CheckCircle2 size={14} className="text-green-600" />
          Data refreshed: {lastUpdated.toLocaleString()}
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Award size={19} className="text-violet-600" />
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {program?.name || "Loyalty Program"}
              </h2>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {program?.description || "Program configuration overview"}
            </p>
          </div>

          <span
            className={`inline-flex w-fit items-center rounded-full px-3 py-1.5 text-xs font-semibold ${
              program?.enabled
                ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300"
                : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
            }`}
          >
            {program?.enabled ? "Program Active" : "Program Disabled"}
          </span>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Earning Rate</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.pointsPerCurrencyUnit ?? "—"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Points per currency unit
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Minimum Order</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.minimumOrderAmount ?? "—"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Eligible order threshold
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Active Tiers</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {loading ? "—" : activeTiers.length}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Configured membership levels
            </p>
          </div>

          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Points Expiry</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.pointsExpiryDays
                ? `${program.pointsExpiryDays} days`
                : "No expiry"}
            </p>
            <p className="mt-1 text-xs text-gray-400">
              Current program setting
            </p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Eligible Payment Statuses
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(program?.eligiblePaymentStatuses || []).length ? (
                program?.eligiblePaymentStatuses.map((status) => (
                  <span
                    key={status}
                    className="rounded-full bg-green-50 px-2.5 py-1 text-xs font-semibold text-green-700 dark:bg-green-950/40 dark:text-green-300"
                  >
                    {status}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">Not configured</span>
              )}
            </div>
          </div>

          <div className="rounded-xl border border-gray-100 p-4 dark:border-gray-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Eligible Order Statuses
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(program?.eligibleOrderStatuses || []).length ? (
                program?.eligibleOrderStatuses.map((status) => (
                  <span
                    key={status}
                    className="rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:bg-blue-950/40 dark:text-blue-300"
                  >
                    {status}
                  </span>
                ))
              ) : (
                <span className="text-xs text-gray-400">Not configured</span>
              )}
            </div>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Customer Accounts",
            value: summary?.totalAccounts,
            icon: Users,
            color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
            note: "Customers with reward accounts",
          },
          {
            label: "Outstanding Points",
            value: summary?.outstandingPoints,
            icon: Coins,
            color: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300",
            note: "Current total customer balance",
          },
          {
            label: "Lifetime Earned",
            value: summary?.lifetimeEarned,
            icon: TrendingUp,
            color: "bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-300",
            note: "Total points credited",
          },
          {
            label: "Lifetime Redeemed",
            value: summary?.lifetimeRedeemed,
            icon: Gift,
            color: "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-300",
            note: "Total points redeemed",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500">
                  {item.label}
                </p>
                <div className={`rounded-xl p-2.5 ${item.color}`}>
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(item.value)}
              </p>
              <p className="mt-1 text-xs text-gray-400">{item.note}</p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900 xl:col-span-2">
          <div className="mb-5 flex items-center gap-2">
            <Activity size={19} className="text-violet-600" />
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Transaction Activity
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                All-time transaction counts by type
              </p>
            </div>
          </div>

          {loading ? (
            <div className="py-12 text-center text-sm text-gray-500">
              <Loader2 size={22} className="mx-auto mb-2 animate-spin" />
              Loading transaction analytics...
            </div>
          ) : (
            <div className="space-y-5">
              {transactionRows.map((item) => {
                const width = (item.count / maxTransactionCount) * 100;

                return (
                  <div key={item.key}>
                    <div className="mb-2 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                          {item.label}
                        </p>
                        <p className="text-xs text-gray-400">
                          {item.description}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-bold tabular-nums text-gray-900 dark:text-white">
                          {formatNumber(item.count)}
                        </p>
                        <p className="text-xs text-gray-500">transactions</p>
                      </div>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                      <div
                        className="h-full rounded-full bg-violet-500 transition-all"
                        style={{ width: `${width}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <div className="mt-6 grid grid-cols-2 gap-3 border-t border-gray-100 pt-5 dark:border-gray-800">
            <div>
              <p className="text-xs text-gray-500">Total Transactions</p>
              <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(totalTransactions)}
              </p>
            </div>
            <div>
              <p className="text-xs text-gray-500">Transaction Points Volume</p>
              <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(totalTransactionPoints)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="mb-5 flex items-center gap-2">
            <Target size={19} className="text-violet-600" />
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Redemption Performance
            </h2>
          </div>

          <div className="rounded-xl bg-violet-50 p-4 dark:bg-violet-950/30">
            <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
              Redemption Rate
            </p>
            <p className="mt-2 text-3xl font-bold text-violet-800 dark:text-violet-200">
              {loading ? "—" : formatPercent(redemptionRate)}
            </p>
            <p className="mt-1 text-xs text-violet-600 dark:text-violet-400">
              Redeemed points compared with lifetime earned
            </p>
          </div>

          <div className="mt-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <TrendingUp size={17} className="text-green-600" />
                Earned Points
              </div>
              <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(earnedPoints)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-300">
                <TrendingDown size={17} className="text-orange-600" />
                Redeemed Points
              </div>
              <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(redeemedPoints)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Average Earned / Transaction
              </span>
              <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(Math.round(averageEarned))}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-gray-600 dark:text-gray-300">
                Average Redeemed / Transaction
              </span>
              <span className="font-semibold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : formatNumber(Math.round(averageRedeemed))}
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-5">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Transaction Points Breakdown
          </h2>
          <p className="mt-1 text-xs text-gray-500">
            Recorded points volume grouped by transaction type
          </p>
        </div>

        <div className="space-y-4">
          {transactionRows.map((item) => {
            const width = (item.points / maxTransactionPoints) * 100;

            return (
              <div key={item.key}>
                <div className="mb-1.5 flex items-center justify-between gap-3">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-200">
                    {item.label}
                  </span>
                  <span className="text-sm font-semibold tabular-nums text-gray-900 dark:text-white">
                    {formatNumber(item.points)} points
                  </span>
                </div>
                <div className="h-2.5 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-indigo-500 transition-all"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <p className="text-xs text-gray-400">
        Analytics are based on all-time reward point account and transaction
        aggregates returned by the backend. Transaction counts are not
        date-filtered.
      </p>
    </div>
  );
}
