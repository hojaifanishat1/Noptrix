"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  Bike,
  CheckCircle2,
  Clock3,
  Download,
  Package,
  RefreshCw,
  TrendingUp,
  XCircle,
} from "lucide-react";

import { AdminAuthGuard } from "@/components/common/AdminAuthGuard";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { useAuthStore } from "@/stores/auth.store";
import { hasPermission } from "@/lib/permissions/permission";
import {
  getDeliveryReportSummary,
  type DeliveryReportSummary,
} from "@/services/api/delivery-reports.api";

function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function number(value: number) {
  return new Intl.NumberFormat().format(value);
}

function money(value: number, currency: string) {
  return new Intl.NumberFormat(undefined, {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(value);
}

function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: string | number;
  description?: string;
  icon: typeof Package;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between gap-3 pt-5">
          <div>
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
            {description && (
              <p className="mt-1 text-xs text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Icon className="h-5 w-5" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function DeliveryReportsContent() {
  const user = useAuthStore((state) => state.user);
  const allowed = hasPermission(user, "reports.delivery.read");

  const today = dateInputValue(new Date());
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 29);

  const [from, setFrom] = useState(dateInputValue(thirtyDaysAgo));
  const [to, setTo] = useState(today);
  const [report, setReport] = useState<DeliveryReportSummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const loadReport = useCallback(async () => {
    if (!from || !to || from > to) {
      setError("Please select a valid date range.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const result = await getDeliveryReportSummary(from, to);
      setReport(result);
    } catch (err: unknown) {
      const apiError = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };

      setError(
        apiError.response?.data?.message ??
          apiError.message ??
          "Unable to load delivery reports.",
      );
      setReport(null);
    } finally {
      setLoading(false);
    }
  }, [from, to]);

  useEffect(() => {
    if (allowed) {
      void loadReport();
    }
  }, [allowed, loadReport]);

  const exportCSV = () => {
    if (!report) return;

    const rows: unknown[][] = [
      ["Delivery Report", `${report.range.from} - ${report.range.to}`],
      [],
      ["Metric", "Value"],
      ["Total Deliveries", report.totals.total],
      ["Delivered", report.totals.delivered],
      ["Failed", report.totals.failed],
      ["Cancelled", report.totals.cancelled],
      ["Returned", report.totals.returned],
      ["Active", report.totals.active],
      ["Success Rate (%)", report.totals.successRate],
      [
        "Average Delivery Minutes",
        report.totals.averageDeliveryMinutes ?? "N/A",
      ],
      [],
      ["Status", "Count"],
      ...report.statusBreakdown.map((item) => [item.status, item.count]),
      [],
      ["Currency", "Delivery Count", "Total Fees", "Delivered Fees"],
      ...report.feeTotals.map((item) => [
        item.currency,
        item.deliveryCount,
        item.totalFees,
        item.deliveredFees,
      ]),
      [],
      ["Date", "Total", "Delivered", "Failed"],
      ...report.dailyTrend.map((item) => [
        item.date,
        item.total,
        item.delivered,
        item.failed,
      ]),
      [],
      ["Rider", "Rider Code", "Total", "Delivered", "Failed", "Success Rate"],
      ...report.riderPerformance.map((item) => [
        item.riderName,
        item.riderCode,
        item.total,
        item.delivered,
        item.failed,
        item.successRate,
      ]),
      [],
      ["Failure Reason", "Count"],
      ...report.failureReasons.map((item) => [item.reason, item.count]),
    ];

    const csv = rows.map((row) => row.map(csvCell).join(",")).join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `noptrix-delivery-report-${from}-to-${to}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  const maxDaily = Math.max(
    1,
    ...(report?.dailyTrend.map((item) => item.total) ?? []),
  );

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">Delivery Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Actual delivery performance, fees and rider analytics from delivery
            records.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={exportCSV}
            disabled={!report || loading}
          >
            <Download className="mr-2 h-4 w-4" />
            Export CSV
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => void loadReport()}
            disabled={loading}
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </div>
      </header>

      <Card>
        <CardContent>
          <div className="flex flex-wrap items-end gap-3 pt-5">
            <label className="space-y-1 text-sm">
              <span className="block text-muted-foreground">From</span>
              <input
                type="date"
                value={from}
                max={to}
                onChange={(event) => setFrom(event.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3"
              />
            </label>

            <label className="space-y-1 text-sm">
              <span className="block text-muted-foreground">To</span>
              <input
                type="date"
                value={to}
                min={from}
                max={today}
                onChange={(event) => setTo(event.target.value)}
                className="h-10 rounded-md border border-border bg-background px-3"
              />
            </label>

            <Button
              type="button"
              onClick={() => void loadReport()}
              disabled={loading}
            >
              Apply Filters
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-4 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          {error}
        </div>
      )}

      {loading && !report && (
        <p className="py-10 text-center text-sm text-muted-foreground">
          Loading delivery analytics...
        </p>
      )}

      {report && (
        <>
          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Total Deliveries"
              value={number(report.totals.total)}
              description="Created in selected period"
              icon={Package}
            />
            <MetricCard
              label="Delivered"
              value={number(report.totals.delivered)}
              description={`${report.totals.successRate}% success rate`}
              icon={CheckCircle2}
            />
            <MetricCard
              label="Active Deliveries"
              value={number(report.totals.active)}
              description="Currently in progress"
              icon={Activity}
            />
            <MetricCard
              label="Failed Deliveries"
              value={number(report.totals.failed)}
              description={`${number(report.totals.cancelled)} cancelled`}
              icon={XCircle}
            />
            <MetricCard
              label="Delivery Success Rate"
              value={`${report.totals.successRate}%`}
              description="Delivered / total deliveries"
              icon={TrendingUp}
            />
            <MetricCard
              label="Average Delivery Time"
              value={
                report.totals.averageDeliveryMinutes === null
                  ? "N/A"
                  : `${number(report.totals.averageDeliveryMinutes)} min`
              }
              description="Created to delivered time"
              icon={Clock3}
            />
            <MetricCard
              label="Returned"
              value={number(report.totals.returned)}
              description="Returned delivery records"
              icon={Package}
            />
            <MetricCard
              label="Cancelled"
              value={number(report.totals.cancelled)}
              description="Cancelled delivery records"
              icon={XCircle}
            />
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Delivery Status Breakdown</CardTitle>
              </CardHeader>
              <CardContent>
                {report.statusBreakdown.length === 0 ? (
                  <p className="py-6 text-sm text-muted-foreground">
                    No delivery records in this period.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {report.statusBreakdown.map((item) => {
                      const percentage = report.totals.total
                        ? (item.count / report.totals.total) * 100
                        : 0;

                      return (
                        <div key={item.status}>
                          <div className="mb-1 flex justify-between gap-3 text-sm">
                            <span className="capitalize">
                              {item.status.replaceAll("_", " ")}
                            </span>
                            <span className="font-semibold tabular-nums">
                              {number(item.count)} · {percentage.toFixed(1)}%
                            </span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-muted">
                            <div
                              className="h-full rounded-full bg-primary"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Delivery Fee Summary</CardTitle>
              </CardHeader>
              <CardContent>
                {report.feeTotals.length === 0 ? (
                  <p className="py-6 text-sm text-muted-foreground">
                    No fee records available.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {report.feeTotals.map((item) => (
                      <div
                        key={item.currency}
                        className="rounded-lg border border-border p-4"
                      >
                        <div className="flex justify-between gap-3">
                          <span className="font-semibold">{item.currency}</span>
                          <span className="text-sm text-muted-foreground">
                            {number(item.deliveryCount)} deliveries
                          </span>
                        </div>
                        <div className="mt-3 grid grid-cols-2 gap-3">
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Total Fees
                            </p>
                            <p className="mt-1 font-semibold tabular-nums">
                              {money(item.totalFees, item.currency)}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-muted-foreground">
                              Delivered Fees
                            </p>
                            <p className="mt-1 font-semibold tabular-nums">
                              {money(item.deliveredFees, item.currency)}
                            </p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p className="mt-3 text-xs text-muted-foreground">
                  Fees are grouped by currency; different currencies are never
                  combined.
                </p>
              </CardContent>
            </Card>
          </section>

          <Card>
            <CardHeader>
              <CardTitle>Daily Delivery Trend</CardTitle>
            </CardHeader>
            <CardContent>
              {report.dailyTrend.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">
                  No trend data available.
                </p>
              ) : (
                <div className="space-y-3">
                  {report.dailyTrend.map((item) => (
                    <div
                      key={item.date}
                      className="grid grid-cols-[90px_1fr_65px] items-center gap-3"
                    >
                      <span className="text-xs text-muted-foreground">
                        {item.date}
                      </span>
                      <div className="h-3 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-primary"
                          style={{ width: `${(item.total / maxDaily) * 100}%` }}
                        />
                      </div>
                      <span className="text-right text-sm font-semibold tabular-nums">
                        {number(item.total)}
                      </span>
                    </div>
                  ))}
                  <p className="text-xs text-muted-foreground">
                    Bar length represents total deliveries created on each date.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Rider Performance</CardTitle>
            </CardHeader>
            <CardContent>
              {report.riderPerformance.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">
                  No assigned rider records in this period.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <DataTable
                    data={report.riderPerformance}
                    getRowKey={(rider, rowIndex) =>
                      String(rider.riderId ?? rowIndex)
                    }
                    className="min-w-[650px]"
                    columns={[
                      {
                        key: "column-1",
                        header: "Rider",
                        className: "p-3",
                        headerClassName: "p-3",
                        cell: (rider, rowIndex) => (
                          <div>
                            <div className="flex items-center gap-2">
                              <Bike className="h-4 w-4 text-muted-foreground" />
                              <div>
                                <p className="font-medium">{rider.riderName}</p>
                                <p className="text-xs text-muted-foreground">
                                  {rider.riderCode || rider.riderId}
                                </p>
                              </div>
                            </div>
                          </div>
                        ),
                      },
                      {
                        key: "column-2",
                        header: "Total",
                        className: "p-3 text-right tabular-nums",
                        headerClassName: "p-3 text-right",
                        cell: (rider, rowIndex) => (
                          <div>{number(rider.total)}</div>
                        ),
                      },
                      {
                        key: "column-3",
                        header: "Delivered",
                        className: "p-3 text-right tabular-nums",
                        headerClassName: "p-3 text-right",
                        cell: (rider, rowIndex) => (
                          <div>{number(rider.delivered)}</div>
                        ),
                      },
                      {
                        key: "column-4",
                        header: "Failed",
                        className: "p-3 text-right tabular-nums",
                        headerClassName: "p-3 text-right",
                        cell: (rider, rowIndex) => (
                          <div>{number(rider.failed)}</div>
                        ),
                      },
                      {
                        key: "column-5",
                        header: "Success Rate",
                        className: "p-3 text-right tabular-nums",
                        headerClassName: "p-3 text-right",
                        cell: (rider, rowIndex) => (
                          <div>{rider.successRate}%</div>
                        ),
                      },
                    ]}
                  />
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Failed Delivery Reasons</CardTitle>
            </CardHeader>
            <CardContent>
              {report.failureReasons.length === 0 ? (
                <p className="py-6 text-sm text-muted-foreground">
                  No recorded failure reasons in this period.
                </p>
              ) : (
                <div className="space-y-3">
                  {report.failureReasons.map((item) => (
                    <div
                      key={item.reason}
                      className="flex items-center justify-between gap-4 rounded-lg border border-border p-3"
                    >
                      <span className="text-sm">{item.reason}</span>
                      <span className="font-semibold tabular-nums">
                        {number(item.count)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </main>
  );
}

export default function DeliveryReportsPage() {
  return (
    <AdminAuthGuard>
      <DeliveryReportsContent />
    </AdminAuthGuard>
  );
}
