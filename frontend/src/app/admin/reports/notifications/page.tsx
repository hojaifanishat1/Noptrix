"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bell,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Download,
  Eye,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";

import { AdminAuthGuard } from "@/components/common/AdminAuthGuard";
import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/Card";
import { useAuthStore } from "@/stores/auth.store";
import { hasPermission } from "@/lib/permissions/permission";
import {
  getBroadcastDetails,
  getBroadcastHistory,
} from "@/services/api/broadcast.api";
import type {
  BroadcastCampaign,
  BroadcastPagination,
  BroadcastReport,
} from "@/features/announcements/broadcast.types";

interface CampaignRow {
  campaign: BroadcastCampaign;
  report: BroadcastReport | null;
}

const EMPTY_DELIVERY = {
  pending: 0,
  sent: 0,
  delivered: 0,
  failed: 0,
  skipped: 0,
};

function number(value: number) {
  return new Intl.NumberFormat().format(value);
}

function dateLabel(value: string) {
  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "Unknown date"
    : date.toLocaleString();
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}

function MetricCard({
  label,
  value,
  description,
  icon: Icon,
}: {
  label: string;
  value: number | string;
  description?: string;
  icon: typeof Bell;
}) {
  return (
    <Card>
      <CardContent>
        <div className="flex items-start justify-between gap-3 pt-5">
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums">
              {typeof value === "number" ? number(value) : value}
            </p>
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

function StatusMetric({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div className="rounded-lg border border-border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold tabular-nums">
        {number(value)}
      </p>
    </div>
  );
}

export default function NotificationAnalyticsPage() {
  const user = useAuthStore((state) => state.user);
  const allowed = hasPermission(user, "broadcast.read");

  const [rows, setRows] = useState<CampaignRow[]>([]);
  const [pagination, setPagination] =
    useState<BroadcastPagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [detailFailures, setDetailFailures] = useState(0);

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError("");
    setDetailFailures(0);

    try {
      // Load the latest 20 campaigns.
      const history = await getBroadcastHistory(page, 20);

      setPagination(history.pagination);

      // Fetch actual notification and delivery reports for each campaign.
      const results = await Promise.allSettled(
        history.items.map((campaign) =>
          getBroadcastDetails(campaign.broadcastId),
        ),
      );

      let failures = 0;

      const nextRows: CampaignRow[] = results.map((result, index) => {
        if (result.status === "fulfilled") {
          return {
            campaign: result.value.campaign,
            report: result.value.report,
          };
        }

        failures += 1;

        return {
          campaign: history.items[index],
          report: null,
        };
      });

      setRows(nextRows);
      setDetailFailures(failures);
    } catch (err: unknown) {
      const apiError = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };

      setError(
        apiError.response?.data?.message ??
          apiError.message ??
          "Unable to load notification analytics.",
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    if (allowed) {
      void loadAnalytics();
    }
  }, [allowed, loadAnalytics]);

  const totals = useMemo(() => {
    const result = {
      campaigns: rows.length,
      recipients: 0,
      queued: 0,
      queueFailures: 0,
      notificationsCreated: 0,
      pending: 0,
      sent: 0,
      partial: 0,
      failed: 0,
      read: 0,
      delivery: { ...EMPTY_DELIVERY },
    };

    for (const row of rows) {
      result.recipients += row.campaign.recipientCount;
      result.queued += row.campaign.queuedCount;
      result.queueFailures += row.campaign.failedCount;

      if (!row.report) continue;

      result.notificationsCreated += row.report.notificationsCreated;
      result.pending += row.report.pending;
      result.sent += row.report.sent;
      result.partial += row.report.partial;
      result.failed += row.report.failed;
      result.read += row.report.read;

      result.delivery.pending += row.report.delivery.pending;
      result.delivery.sent += row.report.delivery.sent;
      result.delivery.delivered += row.report.delivery.delivered;
      result.delivery.failed += row.report.delivery.failed;
      result.delivery.skipped += row.report.delivery.skipped;
    }

    return result;
  }, [rows]);

  const readRate =
    totals.notificationsCreated > 0
      ? `${(
          (totals.read / totals.notificationsCreated) *
          100
        ).toFixed(1)}%`
      : "0%";

  const exportCSV = () => {
    const headers = [
      "Campaign ID",
      "Title",
      "Created At",
      "Audience",
      "Priority",
      "Recipients",
      "Queued",
      "Queue Failures",
      "Notifications Created",
      "Pending",
      "Sent",
      "Partial",
      "Failed",
      "Read",
      "Delivery Pending",
      "Delivery Sent",
      "Delivery Delivered",
      "Delivery Failed",
      "Delivery Skipped",
    ];

    const data = rows.map(({ campaign, report }) => [
      campaign.broadcastId,
      campaign.title,
      campaign.createdAt,
      campaign.audience,
      campaign.priority,
      campaign.recipientCount,
      campaign.queuedCount,
      campaign.failedCount,
      report?.notificationsCreated ?? "",
      report?.pending ?? "",
      report?.sent ?? "",
      report?.partial ?? "",
      report?.failed ?? "",
      report?.read ?? "",
      report?.delivery.pending ?? "",
      report?.delivery.sent ?? "",
      report?.delivery.delivered ?? "",
      report?.delivery.failed ?? "",
      report?.delivery.skipped ?? "",
    ]);

    const csv = [
      headers,
      ...data,
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\n");

    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8;",
    });

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");

    anchor.href = url;
    anchor.download = `noptrix-notification-analytics-page-${page}.csv`;
    anchor.click();

    URL.revokeObjectURL(url);
  };

  return (
    <AdminAuthGuard>
      <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-primary/10 p-3 text-primary">
              <Bell className="h-6 w-6" />
            </div>

            <div>
              <h1 className="text-2xl font-bold">
                Notification Analytics
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Monitor broadcast campaigns, notification status, read
                activity and channel delivery.
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Latest campaigns · 20 campaigns per page
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => void loadAnalytics()}
              disabled={loading}
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  loading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={exportCSV}
              disabled={rows.length === 0}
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
                You do not have permission to view notification analytics.
                Ask the OWNER to grant broadcast.read.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
              >
                {error}
              </div>
            )}

            {detailFailures > 0 && (
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-sm text-amber-800 dark:text-amber-300">
                {detailFailures} campaign report(s) could not be loaded.
                Aggregate metrics include only successfully loaded reports.
              </div>
            )}

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">
                Campaign & Queue Overview
              </h2>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Campaigns"
                  value={totals.campaigns}
                  description="Campaigns on this page"
                  icon={Bell}
                />
                <MetricCard
                  label="Recipients"
                  value={totals.recipients}
                  description="Campaign recipient totals"
                  icon={Eye}
                />
                <MetricCard
                  label="Queued"
                  value={totals.queued}
                  description="Notifications queued"
                  icon={Send}
                />
                <MetricCard
                  label="Queue Failures"
                  value={totals.queueFailures}
                  description="Failed while queuing"
                  icon={XCircle}
                />
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-lg font-semibold">
                Notification Status
              </h2>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <MetricCard
                  label="Notification Records"
                  value={totals.notificationsCreated}
                  icon={Bell}
                />
                <MetricCard
                  label="Sent"
                  value={totals.sent}
                  icon={CheckCircle2}
                />
                <MetricCard
                  label="Pending"
                  value={totals.pending}
                  icon={Clock3}
                />
                <MetricCard
                  label="Failed"
                  value={totals.failed}
                  icon={XCircle}
                />
                <MetricCard
                  label="Partial"
                  value={totals.partial}
                  icon={Send}
                />
                <MetricCard
                  label="Read"
                  value={totals.read}
                  icon={Eye}
                />
                <MetricCard
                  label="Read Rate"
                  value={readRate}
                  description="Read records / created records"
                  icon={Eye}
                />
              </div>
            </section>

            <Card>
              <CardHeader>
                <CardTitle>Channel Delivery Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
                  <StatusMetric
                    label="Pending"
                    value={totals.delivery.pending}
                  />
                  <StatusMetric
                    label="Sent"
                    value={totals.delivery.sent}
                  />
                  <StatusMetric
                    label="Delivered"
                    value={totals.delivery.delivered}
                  />
                  <StatusMetric
                    label="Failed"
                    value={totals.delivery.failed}
                  />
                  <StatusMetric
                    label="Skipped"
                    value={totals.delivery.skipped}
                  />
                </div>

                <p className="mt-4 text-xs text-muted-foreground">
                  Delivery figures count channel delivery records, not unique
                  customers. Queued notifications are not counted as delivered.
                  Read status is tracked separately from delivery status.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <CardTitle>Campaign Performance</CardTitle>
                  <span className="text-xs text-muted-foreground">
                    {pagination?.total ?? 0} total campaigns
                  </span>
                </div>
              </CardHeader>

              <CardContent>
                {loading && rows.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    Loading notification analytics...
                  </p>
                ) : rows.length === 0 ? (
                  <p className="py-10 text-center text-sm text-muted-foreground">
                    {error
                      ? "Campaign data could not be loaded."
                      : "No broadcast campaigns found."}
                  </p>
                ) : (
                  <div className="space-y-4">
                    {rows.map(({ campaign, report }) => (
                      <article
                        key={campaign.broadcastId}
                        className="rounded-xl border border-border p-4"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="break-words font-semibold">
                              {campaign.title}
                            </h3>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {dateLabel(campaign.createdAt)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              {campaign.audience === "ALL_ACTIVE_CUSTOMERS"
                                ? "All active customers"
                                : "Selected customers"}
                              {" · "}
                              Priority: {campaign.priority}
                            </p>
                          </div>

                          <span className="rounded-md bg-muted px-2 py-1 text-xs">
                            {campaign.broadcastId}
                          </span>
                        </div>

                        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
                          <StatusMetric
                            label="Recipients"
                            value={campaign.recipientCount}
                          />
                          <StatusMetric
                            label="Queued"
                            value={campaign.queuedCount}
                          />
                          <StatusMetric
                            label="Queue Failed"
                            value={campaign.failedCount}
                          />
                          <StatusMetric
                            label="Created"
                            value={report?.notificationsCreated ?? 0}
                          />
                          <StatusMetric
                            label="Sent"
                            value={report?.sent ?? 0}
                          />
                          <StatusMetric
                            label="Delivered"
                            value={report?.delivery.delivered ?? 0}
                          />
                          <StatusMetric
                            label="Read"
                            value={report?.read ?? 0}
                          />
                        </div>

                        {!report && (
                          <p className="mt-3 text-xs text-amber-700 dark:text-amber-300">
                            Notification report unavailable for this campaign.
                          </p>
                        )}
                      </article>
                    ))}
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                  <p className="text-sm text-muted-foreground">
                    Page {pagination?.page ?? page} of{" "}
                    {pagination?.totalPages ?? 0}
                  </p>

                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={loading || page <= 1}
                      onClick={() =>
                        setPage((current) => Math.max(1, current - 1))
                      }
                    >
                      <ChevronLeft className="mr-1 h-4 w-4" />
                      Previous
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      disabled={
                        loading ||
                        !pagination ||
                        page >= pagination.totalPages
                      }
                      onClick={() => setPage((current) => current + 1)}
                    >
                      Next
                      <ChevronRight className="ml-1 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </main>
    </AdminAuthGuard>
  );
}
