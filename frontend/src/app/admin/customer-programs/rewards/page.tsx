"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "@/services/api/client";
import {
  Award,
  Users,
  Coins,
  TrendingUp,
  RefreshCw,
  Search,
  CircleAlert,
  CheckCircle2,
  Crown,
  Medal,
  Star,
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

type LoyaltyTier = {
  key: string;
  name: string;
  minLifetimePoints: number;
  earningMultiplier: number;
  benefits: string[];
  sortOrder: number;
  active: boolean;
};

type LoyaltyProgram = {
  name: string;
  description: string;
  enabled: boolean;
  pointsPerCurrencyUnit: number;
  minimumOrderAmount: number;
  pointsExpiryDays: number | null;
  tiers: LoyaltyTier[];
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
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

function getError(error: unknown) {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    e.response?.data?.message ||
    e.message ||
    "Unable to load customer rewards."
  );
}

function customerOf(account: RewardAccount): Customer {
  return typeof account.userId === "string"
    ? { _id: account.userId }
    : account.userId;
}

function formatNumber(value?: number) {
  return new Intl.NumberFormat().format(Number(value || 0));
}

function getTier(account: RewardAccount, tiers: LoyaltyTier[]) {
  const active = tiers
    .filter(
      (tier) =>
        tier.active &&
        tier.minLifetimePoints <= account.lifetimeEarned,
    )
    .sort(
      (a, b) =>
        b.minLifetimePoints - a.minLifetimePoints ||
        a.sortOrder - b.sortOrder,
    );

  if (active.length) return active[0];

  return [...tiers]
    .filter((tier) => tier.active)
    .sort((a, b) => a.minLifetimePoints - b.minLifetimePoints)[0];
}

function initials(name?: string) {
  if (!name) return "CU";
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
}

function tierStyle(key?: string) {
  switch (key?.toUpperCase()) {
    case "GOLD":
      return "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300";
    case "SILVER":
      return "bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200";
    case "BRONZE":
      return "bg-orange-100 text-orange-800 dark:bg-orange-950/50 dark:text-orange-300";
    default:
      return "bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300";
  }
}

export default function CustomerRewardsPage() {
  const [accounts, setAccounts] = useState<RewardAccount[]>([]);
  const [program, setProgram] = useState<LoyaltyProgram | null>(null);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [tierFilter, setTierFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadData = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");
    setNotice("");

    try {
      const [accountsResponse, programResponse] = await Promise.all([
        apiClient.get("/reward-points/admin/accounts", {
          params: {
            page,
            limit: 100,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        apiClient.get("/loyalty/admin/program"),
      ]);

      const accountData = accountsResponse.data as {
        data?: RewardAccount[];
        pagination?: Pagination;
      };

      setAccounts(accountData.data || []);
      setPagination(
        accountData.pagination || {
          page,
          limit: 100,
          total: 0,
          totalPages: 1,
        },
      );

      setProgram(unwrap<LoyaltyProgram>(programResponse));
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const enrichedAccounts = useMemo(
    () =>
      accounts.map((account) => ({
        account,
        customer: customerOf(account),
        tier: getTier(account, program?.tiers || []),
      })),
    [accounts, program],
  );

  const filteredAccounts = useMemo(
    () =>
      enrichedAccounts.filter(({ tier }) => {
        if (tierFilter === "ALL") return true;
        return (tier?.key || "UNASSIGNED") === tierFilter;
      }),
    [enrichedAccounts, tierFilter],
  );

  const tierCounts = useMemo(() => {
    const counts: Record<string, number> = {};

    enrichedAccounts.forEach(({ tier }) => {
      const key = tier?.key || "UNASSIGNED";
      counts[key] = (counts[key] || 0) + 1;
    });

    return counts;
  }, [enrichedAccounts]);

  const totalBalance = accounts.reduce(
    (sum, account) => sum + account.balance,
    0,
  );

  const totalEarned = accounts.reduce(
    (sum, account) => sum + account.lifetimeEarned,
    0,
  );

  const totalRedeemed = accounts.reduce(
    (sum, account) => sum + account.lifetimeRedeemed,
    0,
  );

  const activeTiers = [...(program?.tiers || [])]
    .filter((tier) => tier.active)
    .sort((a, b) => a.minLifetimePoints - b.minLifetimePoints);

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Award size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white">
              Customer Rewards
            </h1>
            <p className="text-sm text-gray-500 dark:text-gray-400">
              Customer loyalty memberships, reward tiers and points overview.
            </p>
          </div>
        </div>

        <button
          onClick={() => void loadData(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
        >
          <RefreshCw
            size={16}
            className={refreshing ? "animate-spin" : ""}
          />
          Refresh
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

      {notice && (
        <div className="flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-3 text-sm text-green-700 dark:border-green-900 dark:bg-green-950/40 dark:text-green-300">
          <CheckCircle2 size={18} />
          {notice}
        </div>
      )}

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <Crown size={19} className="text-violet-600" />
              <h2 className="font-semibold text-gray-900 dark:text-white">
                {program?.name || "Loyalty Program"}
              </h2>
            </div>
            <p className="mt-1 text-sm text-gray-500">
              {program?.description || "Customer loyalty program settings."}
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

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Points per currency unit</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.pointsPerCurrencyUnit ?? "—"}
            </p>
          </div>
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Minimum order amount</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.minimumOrderAmount ?? "—"}
            </p>
          </div>
          <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800/70">
            <p className="text-xs text-gray-500">Points expiry</p>
            <p className="mt-1 text-xl font-bold text-gray-900 dark:text-white">
              {program?.pointsExpiryDays
                ? `${program.pointsExpiryDays} days`
                : "No expiry"}
            </p>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Customer Accounts",
            value: pagination.total,
            icon: Users,
            color: "bg-blue-50 text-blue-600 dark:bg-blue-950/50 dark:text-blue-300",
          },
          {
            label: "Outstanding Points",
            value: totalBalance,
            icon: Coins,
            color: "bg-violet-50 text-violet-600 dark:bg-violet-950/50 dark:text-violet-300",
          },
          {
            label: "Lifetime Earned",
            value: totalEarned,
            icon: TrendingUp,
            color: "bg-green-50 text-green-600 dark:bg-green-950/50 dark:text-green-300",
          },
          {
            label: "Lifetime Redeemed",
            value: totalRedeemed,
            icon: Medal,
            color: "bg-orange-50 text-orange-600 dark:bg-orange-950/50 dark:text-orange-300",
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
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="mb-4 flex items-center gap-2">
          <Star size={19} className="text-amber-500" />
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Loyalty Tiers
          </h2>
        </div>

        {activeTiers.length === 0 ? (
          <p className="rounded-xl border border-dashed border-gray-200 p-6 text-center text-sm text-gray-500 dark:border-gray-700">
            No active loyalty tiers configured.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {activeTiers.map((tier) => (
              <div
                key={tier.key}
                className="rounded-xl border border-gray-200 p-4 dark:border-gray-700"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-bold ${tierStyle(tier.key)}`}
                  >
                    {tier.name}
                  </span>
                  <span className="text-xs font-semibold text-gray-500">
                    {formatNumber(tierCounts[tier.key] || 0)} customers
                  </span>
                </div>
                <p className="mt-4 text-lg font-bold text-gray-900 dark:text-white">
                  {formatNumber(tier.minLifetimePoints)} points
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Minimum lifetime earned
                </p>
                <p className="mt-3 text-sm font-semibold text-violet-700 dark:text-violet-300">
                  {tier.earningMultiplier}x earning multiplier
                </p>
                {tier.benefits?.length > 0 && (
                  <ul className="mt-3 space-y-1">
                    {tier.benefits.map((benefit, index) => (
                      <li
                        key={`${tier.key}-${index}`}
                        className="text-xs text-gray-500"
                      >
                        • {benefit}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">
              Customer Memberships
            </h2>
            <p className="mt-1 text-xs text-gray-500">
              Showing {formatNumber(filteredAccounts.length)} of{" "}
              {formatNumber(pagination.total)} accounts on this page
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search customer..."
                className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-violet-500 sm:w-64 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              />
            </div>

            <select
              value={tierFilter}
              onChange={(event) => setTierFilter(event.target.value)}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            >
              <option value="ALL">All tiers</option>
              {activeTiers.map((tier) => (
                <option key={tier.key} value={tier.key}>
                  {tier.name}
                </option>
              ))}
              <option value="UNASSIGNED">Unassigned</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <DataTable
            columns={[
              {
                key: "customer",
                header: "Customer",
                className: "px-5 py-4",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ customer }) => {
                  return (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-violet-100 text-xs font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                          {initials(customer.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-gray-900 dark:text-white">
                            {customer.name || "Customer"}
                          </p>
                          <p className="max-w-[220px] truncate text-xs text-gray-500">
                            {customer.email || customer.phone || customer._id}
                          </p>
                        </div>
                      </div>
                    </>
                  );
                },
              },
              {
                key: "loyalty-tier",
                header: "Loyalty Tier",
                className: "px-5 py-4",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ tier }) => {
                  return (
                    <>
                      <span
                        className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${tierStyle(tier?.key)}`}
                      >
                        {tier?.name || "Unassigned"}
                      </span>
                    </>
                  );
                },
              },
              {
                key: "available-points",
                header: "Available Points",
                className:
                  "px-5 py-4 font-bold tabular-nums text-violet-700 dark:text-violet-300",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ account }) => {
                  return <>{formatNumber(account.balance)}</>;
                },
              },
              {
                key: "lifetime-earned",
                header: "Lifetime Earned",
                className:
                  "px-5 py-4 font-medium tabular-nums text-green-700 dark:text-green-400",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ account }) => {
                  return <>{formatNumber(account.lifetimeEarned)}</>;
                },
              },
              {
                key: "redeemed",
                header: "Redeemed",
                className:
                  "px-5 py-4 tabular-nums text-orange-700 dark:text-orange-400",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ account }) => {
                  return <>{formatNumber(account.lifetimeRedeemed)}</>;
                },
              },
              {
                key: "account-status",
                header: "Account Status",
                className: "px-5 py-4",
                headerClassName: "px-5 py-3 font-semibold",
                cell: ({ customer }) => {
                  return (
                    <>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          customer.status === "ACTIVE"
                            ? "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {customer.status || "Unknown"}
                      </span>
                    </>
                  );
                },
              },
            ]}
            data={filteredAccounts}
            getRowKey={(row, index) => String(row.account._id ?? index)}
            loading={loading}
            emptyMessage="No customer memberships found."
          />
        </div>

        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-800">
          <p className="text-xs text-gray-500">
            Page {pagination.page || page} of{" "}
            {Math.max(1, pagination.totalPages || 1)}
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
              disabled={
                page >= Math.max(1, pagination.totalPages || 1) || loading
              }
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-medium disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
