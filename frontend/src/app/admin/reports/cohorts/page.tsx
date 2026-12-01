"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  RefreshCw,
  Download,
  TrendingUp,
  ShoppingCart,
  CalendarDays,
  AlertTriangle,
} from "lucide-react";

import { AdminAuthGuard } from "@/components/common/AdminAuthGuard";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { customersApi } from "@/services/api/customers.api";
import { ordersAdminApi } from "@/services/api/orders-admin.api";
import { useAuthStore } from "@/stores/auth.store";
import { hasPermission } from "@/lib/permissions/permission";
import type { AdminOrder } from "@/features/orders/order.types";
import type { PeopleRecord } from "@/features/people/people.types";

const PAGE_SIZE = 100;
const MAX_PAGES = 1000;
const PERIODS = 12;

interface CustomerRecord extends PeopleRecord {
  accountUserId?: string;
}

interface CohortRow {
  month: string;
  size: number;
  active: number[];
  rates: Array<number | null>;
}

interface CohortData {
  rows: CohortRow[];
  totalCustomers: number;
  customersWithOrders: number;
  repeatCustomers: number;
  averageM1: number | null;
  averageM3: number | null;
  customerCount: number;
  orderCount: number;
  missingUserLinks: number;
  customerCapped: boolean;
  orderCapped: boolean;
}

function monthKey(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getUTCFullYear()}-${String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0")}`;
}

function addMonths(key: string, amount: number) {
  const [year, month] = key.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1 + amount, 1));

  return `${date.getUTCFullYear()}-${String(
    date.getUTCMonth() + 1,
  ).padStart(2, "0")}`;
}

function formatMonth(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString(
    undefined,
    { month: "short", year: "numeric", timeZone: "UTC" },
  );
}

function formatNumber(value: number) {
  return new Intl.NumberFormat().format(value);
}

function percent(value: number | null) {
  return value === null ? "—" : `${value.toFixed(1)}%`;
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
    : "Unable to load cohort analytics.";
}

async function loadAllCustomers() {
  const customers: CustomerRecord[] = [];
  let page = 1;
  let hasNextPage = true;

  while (hasNextPage && page <= MAX_PAGES) {
    const result = await customersApi.getAll({
      page,
      limit: PAGE_SIZE,
    });

    customers.push(
      ...(result.items as CustomerRecord[]),
    );

    hasNextPage = result.pagination.hasNextPage;
    page += 1;
  }

  return {
    customers,
    capped: hasNextPage,
  };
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

function buildCohorts(
  customers: CustomerRecord[],
  orders: AdminOrder[],
  fromMonth: string,
  toMonth: string,
  customerCapped: boolean,
  orderCapped: boolean,
): CohortData {
  const customerByUserId = new Map<
    string,
    { cohortMonth: string; createdAt: number }
  >();

  const cohorts = new Map<string, Set<string>>();
  const orderMonthsByUser = new Map<string, Set<string>>();

  let missingUserLinks = 0;

  for (const customer of customers) {
    const userId = customer.accountUserId;
    const cohortMonth = monthKey(customer.createdAt);
    const createdAt = new Date(customer.createdAt).getTime();

    if (!userId || !cohortMonth || !Number.isFinite(createdAt)) {
      missingUserLinks += 1;
      continue;
    }

    if (cohortMonth < fromMonth || cohortMonth > toMonth) {
      continue;
    }

    customerByUserId.set(userId, {
      cohortMonth,
      createdAt,
    });

    const members = cohorts.get(cohortMonth) ?? new Set<string>();
    members.add(userId);
    cohorts.set(cohortMonth, members);
  }

  for (const order of orders) {
    // A cancelled order is not counted as a purchase.
    if (order.status === "CANCELLED") continue;

    const userId = order.userId;
    const customer = customerByUserId.get(userId);

    if (!customer) continue;

    const orderDate = new Date(order.createdAt).getTime();
    if (!Number.isFinite(orderDate) || orderDate < customer.createdAt) {
      continue;
    }

    const key = monthKey(order.createdAt);
    if (!key) continue;

    const months = orderMonthsByUser.get(userId) ?? new Set<string>();
    months.add(key);
    orderMonthsByUser.set(userId, months);
  }

  const currentMonth = monthKey(new Date().toISOString());

  const rows: CohortRow[] = Array.from(cohorts.entries())
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([cohortMonth, members]) => {
      const active: number[] = [];
      const rates: Array<number | null> = [];

      for (let offset = 0; offset < PERIODS; offset += 1) {
        const activityMonth = addMonths(cohortMonth, offset);

        // Do not report months that have not started yet.
        if (activityMonth > currentMonth) {
          active.push(0);
          rates.push(null);
          continue;
        }

        let count = 0;

        for (const userId of members) {
          if (orderMonthsByUser.get(userId)?.has(activityMonth)) {
            count += 1;
          }
        }

        active.push(count);
        rates.push(
          members.size > 0 ? (count / members.size) * 100 : 0,
        );
      }

      return {
        month: cohortMonth,
        size: members.size,
        active,
        rates,
      };
    });

  const allMembers = Array.from(cohorts.values()).flatMap((set) =>
    Array.from(set),
  );

  const customersWithOrders = allMembers.filter(
    (userId) => (orderMonthsByUser.get(userId)?.size ?? 0) > 0,
  ).length;

  const repeatCustomers = allMembers.filter(
    (userId) => (orderMonthsByUser.get(userId)?.size ?? 0) >= 2,
  ).length;

  function weightedRetention(offset: number) {
    let eligibleCustomers = 0;
    let retainedCustomers = 0;

    for (const row of rows) {
      const targetMonth = addMonths(row.month, offset);

      // Only include cohorts whose target month has started.
      if (targetMonth > currentMonth) continue;

      eligibleCustomers += row.size;
      retainedCustomers += row.active[offset] ?? 0;
    }

    return eligibleCustomers > 0
      ? (retainedCustomers / eligibleCustomers) * 100
      : null;
  }

  const totalCustomers = rows.reduce((sum, row) => sum + row.size, 0);

  return {
    rows,
    totalCustomers,
    customersWithOrders,
    repeatCustomers,
    averageM1: weightedRetention(1),
    averageM3: weightedRetention(3),
    customerCount: customers.length,
    orderCount: orders.length,
    missingUserLinks,
    customerCapped,
    orderCapped,
  };
}

function downloadCSV(data: CohortData) {
  const headers = [
    "Cohort Month",
    "Cohort Size",
    ...Array.from({ length: PERIODS }, (_, index) => `M${index}`),
  ];

  const rows = data.rows.map((row) => [
    row.month,
    row.size,
    ...row.rates.map((rate) =>
      rate === null ? "" : `${rate.toFixed(2)}%`,
    ),
  ]);

  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [headers, ...rows]
    .map((line) => line.map(escape).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF", csv], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = "noptrix-cohort-retention.csv";
  link.click();

  URL.revokeObjectURL(url);
}

function retentionStyle(value: number | null) {
  if (value === null) {
    return "bg-muted/40 text-muted-foreground";
  }

  if (value >= 50) {
    return "bg-emerald-600 text-white";
  }

  if (value >= 30) {
    return "bg-emerald-500/70 text-white";
  }

  if (value >= 15) {
    return "bg-emerald-500/35 text-foreground";
  }

  if (value > 0) {
    return "bg-emerald-500/15 text-foreground";
  }

  return "bg-muted text-muted-foreground";
}

function Metric({
  title,
  value,
  detail,
  icon: Icon,
}: {
  title: string;
  value: string | number;
  detail: string;
  icon: typeof Users;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between gap-3 pt-5">
          <div>
            <p className="text-sm text-muted-foreground">{title}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {typeof value === "number" ? formatNumber(value) : value}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
          </div>
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default function CohortAnalyticsPage() {
  const user = useAuthStore((state) => state.user);
  const allowed = hasPermission(user, "reports.analytics.read");

  const now = new Date();
  const currentMonth = monthKey(now.toISOString());
  const defaultFrom = addMonths(currentMonth, -11);

  const [fromMonth, setFromMonth] = useState(defaultFrom);
  const [toMonth, setToMonth] = useState(currentMonth);
  const [data, setData] = useState<CohortData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (fromMonth > toMonth) {
      setError("Start month cannot be later than end month.");
      setData(null);
      return;
    }

    setLoading(true);
    setError("");

    try {
      const [customerResult, orderResult] = await Promise.all([
        loadAllCustomers(),
        loadAllOrders(),
      ]);

      const result = buildCohorts(
        customerResult.customers,
        orderResult.orders,
        fromMonth,
        toMonth,
        customerResult.capped,
        orderResult.capped,
      );

      setData(result);
    } catch (err) {
      setData(null);
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [fromMonth, toMonth]);

  useEffect(() => {
    if (allowed) {
      void load();
    }
  }, [allowed, load]);

  const maxCohortSize = Math.max(
    1,
    ...(data?.rows.map((row) => row.size) ?? []),
  );

  return (
    <AdminAuthGuard>
      <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Users className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">Cohort Analytics</h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Understand customer retention by registration month and
                repeat purchasing activity.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => data && downloadCSV(data)}
              disabled={!data || data.rows.length === 0 || loading}
            >
              <Download className="mr-2 h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </header>

        {!allowed ? (
          <Card>
            <CardContent>
              <p className="pt-5 text-sm text-muted-foreground">
                You do not have permission to view cohort analytics.
                Ask the OWNER to grant reports.analytics.read.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Registration Cohort Range</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-sm">
                    <span className="font-medium">From month</span>
                    <input
                      type="month"
                      value={fromMonth}
                      max={toMonth}
                      onChange={(event) => setFromMonth(event.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2"
                    />
                  </label>

                  <label className="space-y-2 text-sm">
                    <span className="font-medium">To month</span>
                    <input
                      type="month"
                      value={toMonth}
                      min={fromMonth}
                      max={currentMonth}
                      onChange={(event) => setToMonth(event.target.value)}
                      className="w-full rounded-lg border border-border bg-background px-3 py-2"
                    />
                  </label>
                </div>

                <p className="mt-3 text-xs text-muted-foreground">
                  Cohorts are grouped by customer account creation month.
                  Retention counts customers who placed at least one
                  non-cancelled order in each calendar month.
                </p>
              </CardContent>
            </Card>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {loading && (
              <p className="text-sm text-muted-foreground">
                Loading customers and order history. This may take a little
                time for large datasets...
              </p>
            )}

            {data && (
              <>
                {(data.customerCapped || data.orderCapped) && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                    Data retrieval reached the 100,000-record limit for
                    {data.customerCapped ? " customers" : ""}
                    {data.customerCapped && data.orderCapped ? " and" : ""}
                    {data.orderCapped ? " orders" : ""}. Older records may
                    be missing from this report.
                  </div>
                )}

                {data.missingUserLinks > 0 && (
                  <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
                    {formatNumber(data.missingUserLinks)} customer records
                    did not include a linked account user ID and were
                    excluded from retention matching.
                  </div>
                )}

                <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  <Metric
                    title="Cohort Customers"
                    value={data.totalCustomers}
                    detail="Customers in selected registration months"
                    icon={Users}
                  />
                  <Metric
                    title="Customers with Orders"
                    value={data.customersWithOrders}
                    detail="At least one non-cancelled order"
                    icon={ShoppingCart}
                  />
                  <Metric
                    title="M1 Retention"
                    value={percent(data.averageM1)}
                    detail="Weighted retention in month 1"
                    icon={TrendingUp}
                  />
                  <Metric
                    title="M3 Retention"
                    value={percent(data.averageM3)}
                    detail="Weighted retention in month 3"
                    icon={CalendarDays}
                  />
                </section>

                <Card>
                  <CardHeader>
                    <CardTitle>Cohort Retention Matrix</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Each row is a customer registration cohort. Each
                      column shows the percentage who placed an order in
                      that month after registration.
                    </p>
                  </CardHeader>

                  <CardContent>
                    {data.rows.length === 0 ? (
                      <p className="py-8 text-center text-sm text-muted-foreground">
                        No customer cohorts found in this date range.
                      </p>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full min-w-[850px] border-separate border-spacing-1 text-center text-xs">
                          <thead>
                            <tr>
                              <th className="sticky left-0 z-10 bg-background px-3 py-3 text-left">
                                Cohort
                              </th>
                              <th className="bg-background px-2 py-3">
                                Size
                              </th>
                              {Array.from(
                                { length: PERIODS },
                                (_, index) => (
                                  <th
                                    key={index}
                                    className="bg-background px-2 py-3"
                                  >
                                    M{index}
                                  </th>
                                ),
                              )}
                            </tr>
                          </thead>

                          <tbody>
                            {data.rows.map((row) => (
                              <tr key={row.month}>
                                <th className="sticky left-0 z-10 whitespace-nowrap bg-background px-3 py-2 text-left font-medium">
                                  {formatMonth(row.month)}
                                </th>
                                <td className="rounded-md bg-muted px-2 py-3 font-semibold">
                                  {formatNumber(row.size)}
                                </td>
                                {row.rates.map((rate, index) => (
                                  <td
                                    key={index}
                                    title={
                                      rate === null
                                        ? "Not available yet"
                                        : `${row.active[index]} customers · ${rate.toFixed(1)}%`
                                    }
                                    className={`rounded-md px-2 py-3 font-semibold ${retentionStyle(rate)}`}
                                  >
                                    {percent(rate)}
                                  </td>
                                ))}
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
                      <span>Retention:</span>
                      <span className="rounded px-2 py-1 bg-muted">0%</span>
                      <span className="rounded px-2 py-1 bg-emerald-500/15">
                        1–14.9%
                      </span>
                      <span className="rounded px-2 py-1 bg-emerald-500/35">
                        15–29.9%
                      </span>
                      <span className="rounded px-2 py-1 bg-emerald-500/70 text-white">
                        30–49.9%
                      </span>
                      <span className="rounded px-2 py-1 bg-emerald-600 text-white">
                        50%+
                      </span>
                      <span className="rounded px-2 py-1 bg-muted/40">
                        Not available
                      </span>
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Cohort Size</CardTitle>
                    <p className="text-sm text-muted-foreground">
                      Number of customer accounts created in each month.
                    </p>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      {data.rows.map((row) => (
                        <div key={row.month}>
                          <div className="mb-1 flex justify-between gap-3 text-sm">
                            <span>{formatMonth(row.month)}</span>
                            <span className="font-medium tabular-nums">
                              {formatNumber(row.size)}
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{
                                width: `${(row.size / maxCohortSize) * 100}%`,
                              }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>Data Coverage</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-lg border border-border p-3">
                        <p className="text-xs text-muted-foreground">
                          Customers Loaded
                        </p>
                        <p className="mt-1 text-xl font-semibold">
                          {formatNumber(data.customerCount)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3">
                        <p className="text-xs text-muted-foreground">
                          Orders Loaded
                        </p>
                        <p className="mt-1 text-xl font-semibold">
                          {formatNumber(data.orderCount)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3">
                        <p className="text-xs text-muted-foreground">
                          Repeat Customers
                        </p>
                        <p className="mt-1 text-xl font-semibold">
                          {formatNumber(data.repeatCustomers)}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border p-3">
                        <p className="text-xs text-muted-foreground">
                          Cohort Months
                        </p>
                        <p className="mt-1 text-xl font-semibold">
                          {formatNumber(data.rows.length)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-4 text-xs text-muted-foreground">
                      M0 is the registration month. M1 is the following
                      calendar month. Retention uses unique customer
                      accounts with at least one non-cancelled order.
                      Cohorts whose future month has not started show
                      “—”. This is order-based retention, not app visits
                      or session-based activity.
                    </p>
                  </CardContent>
                </Card>
              </>
            )}
          </>
        )}
      </main>
    </AdminAuthGuard>
  );
}
