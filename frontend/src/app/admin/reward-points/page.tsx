"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";
import {
  Award,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Search,
  History,
  Users,
  Coins,
  TrendingUp,
  X,
  Loader2,
  CircleAlert,
  CheckCircle2,
  Wallet,
  SlidersHorizontal,
} from "lucide-react";

type Customer = {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
};

type RewardAccount = {
  _id: string;
  userId: Customer | string;
  balance: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  updatedAt?: string;
};

type RewardTransaction = {
  _id: string;
  type: string;
  points: number;
  balanceAfter: number;
  description?: string;
  referenceId?: string;
  createdAt?: string;
};

type Summary = {
  totalAccounts: number;
  outstandingPoints: number;
  lifetimeEarned: number;
  lifetimeRedeemed: number;
  transactions?: Record<string, { count: number; points: number }>;
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type HistoryResult = {
  account?: {
    balance: number;
    lifetimeEarned: number;
    lifetimeRedeemed: number;
  } | null;
  items: RewardTransaction[];
  pagination: Pagination;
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

function errorMessage(error: unknown) {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    e.response?.data?.message ||
    e.message ||
    "Something went wrong. Please try again."
  );
}

function numberFormat(value?: number) {
  return new Intl.NumberFormat().format(Number(value || 0));
}

function dateFormat(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function getCustomer(account: RewardAccount): Customer {
  if (typeof account.userId === "string") {
    return { _id: account.userId };
  }
  return account.userId;
}

function getInitials(name?: string) {
  if (!name) return "CU";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

export default function AdminRewardPointsPage() {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [accounts, setAccounts] = useState<RewardAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [selected, setSelected] = useState<RewardAccount | null>(null);
  const [history, setHistory] = useState<HistoryResult | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const [showAdjustment, setShowAdjustment] = useState(false);
  const [adjustmentPoints, setAdjustmentPoints] = useState("");
  const [adjustmentReason, setAdjustmentReason] = useState("");
  const [adjusting, setAdjusting] = useState(false);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadSummary = useCallback(async () => {
    const response = await apiClient.get("/reward-points/admin/summary");
    setSummary(unwrap<Summary>(response));
  }, []);

  const loadAccounts = useCallback(async () => {
    const response = await apiClient.get("/reward-points/admin/accounts", {
      params: {
        page,
        limit: 20,
        ...(search.trim() ? { search: search.trim() } : {}),
      },
    });

    const data = response.data as {
      data?: RewardAccount[];
      pagination?: Pagination;
    };

    setAccounts(data.data || []);
    setPagination(
      data.pagination || {
        page,
        limit: 20,
        total: 0,
        totalPages: 1,
      },
    );
  }, [page, search]);

  const loadPage = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");
    setNotice("");

    try {
      await Promise.all([loadSummary(), loadAccounts()]);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [loadSummary, loadAccounts]);

  useEffect(() => {
    void loadPage();
  }, [loadPage]);

  const loadHistory = async (account: RewardAccount) => {
    const customer = getCustomer(account);
    if (!customer?._id) return;

    setSelected(account);
    setHistory(null);
    setHistoryLoading(true);
    setError("");

    try {
      const response = await apiClient.get(
        `/reward-points/admin/accounts/${customer._id}/history`,
        { params: { page: 1, limit: 30 } },
      );

      setHistory(unwrap<HistoryResult>(response));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setHistoryLoading(false);
    }
  };

  const submitAdjustment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!selected) return;

    const customer = getCustomer(selected);
    const points = Number(adjustmentPoints);
    const reason = adjustmentReason.trim();

    if (!Number.isSafeInteger(points) || points === 0) {
      setError("Enter a non-zero whole number of points.");
      return;
    }

    if (Math.abs(points) > 1000000) {
      setError("Adjustment cannot exceed 1,000,000 points.");
      return;
    }

    if (reason.length < 3 || reason.length > 250) {
      setError("Reason must contain 3 to 250 characters.");
      return;
    }

    setAdjusting(true);
    setError("");
    setNotice("");

    try {
      await apiClient.post(
        `/reward-points/admin/accounts/${customer._id}/adjust`,
        { points, reason },
      );

      setNotice(
        points > 0
          ? `${numberFormat(points)} points credited successfully.`
          : `${numberFormat(Math.abs(points))} points deducted successfully.`,
      );

      setAdjustmentPoints("");
      setAdjustmentReason("");
      setShowAdjustment(false);

      await Promise.all([loadSummary(), loadAccounts()]);

      const updatedResponse = await apiClient.get(
        `/reward-points/admin/accounts/${customer._id}/history`,
        { params: { page: 1, limit: 30 } },
      );

      const updatedHistory = unwrap<HistoryResult>(updatedResponse);
      setHistory(updatedHistory);

      const updatedAccount = accounts.find(
        (account) => getCustomer(account)._id === customer._id,
      );

      if (updatedAccount) {
        setSelected({
          ...updatedAccount,
          balance: updatedHistory.account?.balance ?? updatedAccount.balance,
          lifetimeEarned:
            updatedHistory.account?.lifetimeEarned ??
            updatedAccount.lifetimeEarned,
          lifetimeRedeemed:
            updatedHistory.account?.lifetimeRedeemed ??
            updatedAccount.lifetimeRedeemed,
        });
      }
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setAdjusting(false);
    }
  };

  const totalPages = Math.max(1, pagination.totalPages || 1);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Award size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Reward Points
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Monitor customer points, transaction history and manual adjustments.
            </p>
          </div>
        </div>

        <button
          onClick={() => void loadPage(true)}
          disabled={refreshing || loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200 dark:hover:bg-gray-800"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
          <button onClick={() => setError("")} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
          <CheckCircle2 size={18} />
          {notice}
          <button onClick={() => setNotice("")} className="ml-auto">
            <X size={17} />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Customer Accounts",
            value: summary?.totalAccounts,
            icon: Users,
            color: "text-blue-600 bg-blue-50 dark:bg-blue-950/50",
          },
          {
            label: "Outstanding Points",
            value: summary?.outstandingPoints,
            icon: Wallet,
            color: "text-violet-600 bg-violet-50 dark:bg-violet-950/50",
          },
          {
            label: "Lifetime Earned",
            value: summary?.lifetimeEarned,
            icon: TrendingUp,
            color: "text-green-600 bg-green-50 dark:bg-green-950/50",
          },
          {
            label: "Lifetime Redeemed",
            value: summary?.lifetimeRedeemed,
            icon: Coins,
            color: "text-orange-600 bg-orange-50 dark:bg-orange-950/50",
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {item.label}
                </p>
                <div className={`rounded-xl p-2.5 ${item.color}`}>
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                {loading && !summary ? "—" : numberFormat(item.value)}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900 xl:col-span-2">
          <div className="flex flex-col gap-3 border-b border-gray-100 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Customer Points Accounts
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                {numberFormat(pagination.total)} customer accounts
              </p>
            </div>

            <div className="relative w-full sm:max-w-xs">
              <Search
                size={17}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search name, email or phone..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white dark:focus:ring-violet-900"
              />
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[650px] text-left text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500 dark:bg-gray-800/60 dark:text-gray-400">
                <tr>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Balance</th>
                  <th className="px-5 py-3 font-semibold">Earned</th>
                  <th className="px-5 py-3 font-semibold">Redeemed</th>
                  <th className="px-5 py-3 text-right font-semibold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500">
                      <Loader2 className="mx-auto mb-2 animate-spin" size={22} />
                      Loading customer accounts...
                    </td>
                  </tr>
                ) : accounts.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-12 text-center text-gray-500">
                      <Users size={28} className="mx-auto mb-2 opacity-40" />
                      No reward point accounts found.
                    </td>
                  </tr>
                ) : (
                  accounts.map((account) => {
                    const customer = getCustomer(account);
                    const active =
                      selected &&
                      getCustomer(selected)._id === customer._id;

                    return (
                      <tr
                        key={account._id}
                        className={`transition-colors hover:bg-gray-50 dark:hover:bg-gray-800/50 ${
                          active ? "bg-violet-50/70 dark:bg-violet-950/20" : ""
                        }`}
                      >
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                              {getInitials(customer.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-gray-900 dark:text-white">
                                {customer.name || "Customer"}
                              </p>
                              <p className="max-w-[210px] truncate text-xs text-gray-500">
                                {customer.email || customer.phone || customer._id}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 font-bold tabular-nums text-violet-700 dark:text-violet-300">
                          {numberFormat(account.balance)}
                        </td>
                        <td className="px-5 py-4 tabular-nums text-green-700 dark:text-green-400">
                          {numberFormat(account.lifetimeEarned)}
                        </td>
                        <td className="px-5 py-4 tabular-nums text-orange-700 dark:text-orange-400">
                          {numberFormat(account.lifetimeRedeemed)}
                        </td>
                        <td className="px-5 py-4 text-right">
                          <button
                            onClick={() => void loadHistory(account)}
                            className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:border-violet-300 hover:text-violet-700 dark:border-gray-700 dark:text-gray-200"
                          >
                            View History
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-800">
            <p className="text-xs text-gray-500">
              Page {pagination.page || page} of {totalPages}
            </p>
            <div className="flex gap-2">
              <button
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium disabled:opacity-40 dark:border-gray-700"
              >
                Previous
              </button>
              <button
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium disabled:opacity-40 dark:border-gray-700"
              >
                Next
              </button>
            </div>
          </div>
        </section>

        <section className="min-w-0 rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex items-center justify-between border-b border-gray-100 p-5 dark:border-gray-800">
            <div className="flex items-center gap-2">
              <History size={19} className="text-violet-600" />
              <h2 className="font-semibold text-gray-900 dark:text-white">
                Customer History
              </h2>
            </div>
            {selected && (
              <button
                onClick={() => {
                  setSelected(null);
                  setHistory(null);
                }}
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
                title="Close history"
              >
                <X size={17} />
              </button>
            )}
          </div>

          {!selected ? (
            <div className="flex min-h-[300px] flex-col items-center justify-center p-6 text-center">
              <div className="rounded-2xl bg-violet-50 p-4 text-violet-600 dark:bg-violet-950/50">
                <History size={28} />
              </div>
              <p className="mt-4 font-semibold text-gray-800 dark:text-white">
                Select a customer
              </p>
              <p className="mt-1 text-sm text-gray-500">
                View their points balance and transaction history.
              </p>
            </div>
          ) : (
            <div className="space-y-4 p-5">
              <div>
                <p className="font-semibold text-gray-900 dark:text-white">
                  {getCustomer(selected).name || "Customer"}
                </p>
                <p className="mt-1 break-all text-xs text-gray-500">
                  {getCustomer(selected).email || getCustomer(selected).phone || getCustomer(selected)._id}
                </p>
              </div>

              <div className="rounded-xl bg-violet-50 p-4 dark:bg-violet-950/30">
                <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                  Current Balance
                </p>
                <p className="mt-1 text-2xl font-bold text-violet-800 dark:text-violet-200">
                  {numberFormat(history?.account?.balance ?? selected.balance)} points
                </p>
              </div>

              <button
                onClick={() => {
                  setAdjustmentPoints("");
                  setAdjustmentReason("");
                  setShowAdjustment(true);
                }}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-violet-700"
              >
                <SlidersHorizontal size={17} />
                Adjust Customer Points
              </button>

              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                  Recent Transactions
                </h3>
                <span className="text-xs text-gray-400">
                  {history?.pagination?.total ?? 0} records
                </span>
              </div>

              {historyLoading ? (
                <div className="py-8 text-center text-sm text-gray-500">
                  <Loader2 size={20} className="mx-auto mb-2 animate-spin" />
                  Loading history...
                </div>
              ) : !history?.items?.length ? (
                <div className="rounded-xl border border-dashed border-gray-200 py-8 text-center text-sm text-gray-500 dark:border-gray-700">
                  No transactions found.
                </div>
              ) : (
                <div className="max-h-[430px] space-y-3 overflow-y-auto pr-1">
                  {history.items.map((transaction) => {
                    const positive = ["EARN", "REFUND"].includes(transaction.type);
                    const adjustment = transaction.type === "ADJUSTMENT";

                    return (
                      <div
                        key={transaction._id}
                        className="rounded-xl border border-gray-100 p-3 dark:border-gray-800"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex min-w-0 items-start gap-2">
                            <div
                              className={`mt-0.5 rounded-lg p-2 ${
                                positive
                                  ? "bg-green-50 text-green-600 dark:bg-green-950/40"
                                  : "bg-orange-50 text-orange-600 dark:bg-orange-950/40"
                              }`}
                            >
                              {positive ? (
                                <ArrowDownLeft size={16} />
                              ) : (
                                <ArrowUpRight size={16} />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-gray-800 dark:text-gray-100">
                                {transaction.type.replaceAll("_", " ")}
                              </p>
                              <p className="mt-1 break-words text-xs text-gray-500">
                                {transaction.description || "No description"}
                              </p>
                            </div>
                          </div>
                          <p
                            className={`shrink-0 text-sm font-bold tabular-nums ${
                              positive
                                ? "text-green-600"
                                : "text-orange-600"
                            }`}
                          >
                            {positive ? "+" : "-"}
                            {numberFormat(transaction.points)}
                          </p>
                        </div>
                        <div className="mt-3 flex justify-between gap-2 text-[11px] text-gray-400">
                          <span>{dateFormat(transaction.createdAt)}</span>
                          <span>
                            Balance: {numberFormat(transaction.balanceAfter)}
                          </span>
                        </div>
                        {adjustment && (
                          <p className="mt-1 text-[10px] text-gray-400">
                            Admin adjustment
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </section>
      </div>

      {showAdjustment && selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl dark:border-gray-700 dark:bg-gray-900">
            <div className="mb-5 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  Adjust Reward Points
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  {getCustomer(selected).name || "Customer"}
                </p>
              </div>
              <button
                onClick={() => setShowAdjustment(false)}
                disabled={adjusting}
                className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={submitAdjustment} className="space-y-4">
              <div className="rounded-xl bg-gray-50 p-3 dark:bg-gray-800">
                <p className="text-xs text-gray-500">Available balance</p>
                <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
                  {numberFormat(history?.account?.balance ?? selected.balance)} points
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Points adjustment
                </label>
                <input
                  type="number"
                  step="1"
                  required
                  value={adjustmentPoints}
                  onChange={(event) => setAdjustmentPoints(event.target.value)}
                  placeholder="Example: 100 or -50"
                  className="w-full rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
                <p className="mt-1.5 text-xs text-gray-500">
                  Positive number credits points. Negative number deducts points.
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700 dark:text-gray-200">
                  Reason
                </label>
                <textarea
                  required
                  minLength={3}
                  maxLength={250}
                  rows={3}
                  value={adjustmentReason}
                  onChange={(event) => setAdjustmentReason(event.target.value)}
                  placeholder="Explain why this adjustment is needed..."
                  className="w-full resize-none rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-100 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                />
                <p className="mt-1 text-right text-xs text-gray-400">
                  {adjustmentReason.length}/250
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdjustment(false)}
                  disabled={adjusting}
                  className="flex-1 rounded-xl border border-gray-200 px-4 py-3 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:text-gray-200 dark:hover:bg-gray-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={adjusting}
                  className="flex-1 rounded-xl bg-violet-600 px-4 py-3 text-sm font-semibold text-white hover:bg-violet-700 disabled:opacity-50"
                >
                  {adjusting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Saving...
                    </span>
                  ) : (
                    "Confirm Adjustment"
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
