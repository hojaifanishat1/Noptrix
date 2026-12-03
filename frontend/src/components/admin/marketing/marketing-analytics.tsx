
"use client";

import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api/client";
import {
  AnimatedAreaGraph,
  AnimatedDonutChart,
} from "@/components/admin/analytics/AnalyticsCharts";
import {
  Activity,
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Clock,
  Megaphone,
  RefreshCw,
  Send,
  Image as ImageIcon,
} from "lucide-react";
import {
  EmptyState,
  FilterToolbar,
  LoadingState,
  PageContainer,
  PageHeader,
  StatsCards,
} from "@/components/admin/ui";
import { Button } from "@/components/ui";

type CountItem = {
  status?: string;
  channel?: string;
  total?: number;
  recipients?: number;
  successful?: number;
  failed?: number;
  skipped?: number;
};

type DailyItem = {
  date: string;
  total: number;
};

type AnalyticsData = {
  campaigns?: {
    total?: number;
    byStatus?: CountItem[];
    byChannel?: CountItem[];
    daily?: DailyItem[];
    stats?: {
      recipients?: number;
      successful?: number;
      failed?: number;
      skipped?: number;
    };
  };
  deliveries?: {
    total?: number;
    accepted?: number;
    byStatus?: CountItem[];
    byChannel?: CountItem[];
  };
  banners?: {
    total?: number;
    byStatus?: CountItem[];
  };
};

type ApiResponse = {
  success: boolean;
  data: AnalyticsData;
};

function number(value?: number) {
  return (value ?? 0).toLocaleString();
}

function percent(value: number, total: number) {
  return total > 0 ? `${((value / total) * 100).toFixed(1)}%` : "0%";
}

function Breakdown({
  title,
  items,
  labelKey,
}: {
  title: string;
  items: CountItem[];
  labelKey: "status" | "channel";
}) {
  const total = items.reduce((sum, item) => sum + (item.total ?? 0), 0);

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
      <h2 className="mb-5 font-semibold text-gray-900 dark:text-white">
        {title}
      </h2>
      {items.length === 0 ? (
        <p className="text-sm text-gray-500">No data available.</p>
      ) : (
        <div className="space-y-4">
          {items.map((item, index) => {
            const label = item[labelKey] || "Unknown";
            const count = item.total ?? 0;
            const width = total > 0 ? (count / total) * 100 : 0;

            return (
              <div key={`${label}-${index}`}>
                <div className="mb-2 flex justify-between gap-3 text-sm">
                  <span className="font-medium text-gray-700 dark:text-gray-300">
                    {label}
                  </span>
                  <span className="text-gray-500">
                    {number(count)} · {percent(count, total)}
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-gray-800 dark:bg-gray-200"
                    style={{ width: `${width}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function MarketingAnalytics() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [lastUpdated, setLastUpdated] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get<ApiResponse>(
        "/marketing/analytics/overview",
        {
          params: {
            ...(startDate ? { startDate } : {}),
            ...(endDate ? { endDate } : {}),
          },
        },
      );

      if (!response.data?.success || !response.data.data) {
        throw new Error("Invalid analytics response from server.");
      }

      setData(response.data.data);
      setLastUpdated(new Date().toLocaleString());
    } catch (err) {
      const e = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      setError(
        e.response?.data?.message ||
          e.message ||
          "Unable to load marketing analytics.",
      );
      setData(null);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const campaigns = data?.campaigns;
  const deliveries = data?.deliveries;
  const banners = data?.banners;

  const campaignStats = campaigns?.stats;
  const recipients = campaignStats?.recipients ?? 0;
  const successful = campaignStats?.successful ?? 0;
  const failed = campaignStats?.failed ?? 0;
  const skipped = campaignStats?.skipped ?? 0;

  const daily = campaigns?.daily ?? [];

  return (
    <PageContainer>
        <PageHeader
          title="Marketing Analytics"
          eyebrow="Marketing"
          description="Campaign performance, delivery activity and banner overview."
          icon={BarChart3}
          actions={
            <Button
              variant="outline"
              onClick={() => void load()}
              disabled={loading}
              className="w-full sm:w-auto"
            >
              <RefreshCw
                aria-hidden="true"
                className={`h-4 w-4 ${loading ? "animate-spin motion-reduce:animate-none" : ""}`}
              />
              Refresh
            </Button>
          }
        />

        <FilterToolbar
          className="mb-5"
          onReset={
            startDate || endDate
              ? () => {
                  setStartDate("");
                  setEndDate("");
                }
              : undefined
          }
          resetLabel="Clear dates"
        >
          <div className="flex flex-wrap items-end gap-3">
            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              Start date
              <input
                type="date"
                value={startDate}
                max={endDate || undefined}
                onChange={(event) => setStartDate(event.target.value)}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              />
            </label>

            <label className="grid gap-1 text-xs font-medium text-muted-foreground">
              End date
              <input
                type="date"
                value={endDate}
                min={startDate || undefined}
                onChange={(event) => setEndDate(event.target.value)}
                className="h-10 rounded-lg border border-border bg-background px-3 text-sm text-foreground"
              />
            </label>
          </div>
        </FilterToolbar>

        {error && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
            <AlertCircle size={18} />
            <div>
              <p className="font-semibold">Analytics could not be loaded</p>
              <p className="mt-1">{error}</p>
              <p className="mt-2 text-xs">
                Confirm that the backend analytics endpoint is registered and
                that your owner session is authorized.
              </p>
            </div>
          </div>
        )}

        {loading && !data ? (
          <LoadingState
            label="Loading marketing analytics..."
            className="min-h-64 rounded-xl border border-border bg-card"
          />
        ) : data ? (
          <>
            <StatsCards
              columns={4}
              className="mb-5"
              items={[
                {
                  id: "total-campaigns",
                  label: "Total campaigns",
                  value: number(campaigns?.total),
                  description: "Campaign records in selected period",
                  icon: Megaphone,
                },
                {
                  id: "total-recipients",
                  label: "Total recipients",
                  value: number(recipients),
                  description: "Recipients processed by campaigns",
                  icon: Send,
                },
                {
                  id: "successful-sends",
                  label: "Successful campaign sends",
                  value: number(successful),
                  description: "Accepted by queue or messaging provider",
                  icon: CheckCircle2,
                },
                {
                  id: "failed-deliveries",
                  label: "Failed deliveries",
                  value: number(failed),
                  description: "Campaign delivery failures",
                  icon: AlertCircle,
                },
              ]}
            />

            <StatsCards
              columns={4}
              className="mb-5"
              items={[
                {
                  id: "delivery-records",
                  label: "Delivery records",
                  value: number(deliveries?.total),
                  description: "Recorded delivery attempts",
                  icon: Activity,
                },
                {
                  id: "accepted-deliveries",
                  label: "Accepted deliveries",
                  value: number(deliveries?.accepted),
                  description: "Queued or accepted by provider",
                  icon: CheckCircle2,
                },
                {
                  id: "skipped-recipients",
                  label: "Skipped recipients",
                  value: number(skipped),
                  description: "Not sent due to eligibility or consent",
                  icon: Clock,
                },
                {
                  id: "marketing-banners",
                  label: "Marketing banners",
                  value: number(banners?.total),
                  description: "Total banner records",
                  icon: ImageIcon,
                },
              ]}
            />


            {/* NOPTRIX_MARKETING_ANALYTICS_CHARTS */}
            <section className="mb-5 grid gap-4 lg:grid-cols-2">
              <AnimatedDonutChart
                title="Campaign Status"
                data={(campaigns?.byStatus ?? []).map(item => ({
                  label: item.status ?? "Unknown",
                  value: item.total ?? 0,
                }))}
              />
              <AnimatedDonutChart
                title="Campaign Channels"
                data={(campaigns?.byChannel ?? []).map(item => ({
                  label: item.channel ?? "Unknown",
                  value: item.total ?? 0,
                }))}
              />
              <AnimatedDonutChart
                title="Delivery Status"
                data={(deliveries?.byStatus ?? []).map(item => ({
                  label: item.status ?? "Unknown",
                  value: item.total ?? 0,
                }))}
              />
              <AnimatedDonutChart
                title="Banner Status"
                data={(banners?.byStatus ?? []).map(item => ({
                  label: item.status ?? "Unknown",
                  value: item.total ?? 0,
                }))}
              />
            </section>

            <div className="mb-5">
              <AnimatedAreaGraph
                title="Daily Campaign Creation"
                description="Campaign records created per day"
                data={daily.map(item => ({
                  label: item.date,
                  value: item.total,
                }))}
              />
            </div>

            <section className="mb-5 grid gap-4 lg:grid-cols-2">
              <AnimatedDonutChart
                title="Campaign Status Distribution"
                description="Campaign records grouped by current status"
                data={(campaigns?.byStatus ?? []).map(item => ({
                  label: item.status || "Unknown",
                  value: Number(item.total ?? 0),
                }))}
              />
              <AnimatedDonutChart
                title="Campaign Channel Distribution"
                description="Campaign records grouped by channel"
                data={(campaigns?.byChannel ?? []).map(item => ({
                  label: item.channel || "Unknown",
                  value: Number(item.total ?? 0),
                }))}
              />
            </section>

            <section className="mb-5 grid gap-4 lg:grid-cols-2">
              <Breakdown
                title="Campaign Status"
                items={campaigns?.byStatus ?? []}
                labelKey="status"
              />
              <Breakdown
                title="Campaign Channels"
                items={campaigns?.byChannel ?? []}
                labelKey="channel"
              />
              <Breakdown
                title="Delivery Status"
                items={deliveries?.byStatus ?? []}
                labelKey="status"
              />
              <Breakdown
                title="Delivery Channels"
                items={deliveries?.byChannel ?? []}
                labelKey="channel"
              />
              <Breakdown
                title="Banner Status"
                items={banners?.byStatus ?? []}
                labelKey="status"
              />
              <section className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
                <h2 className="mb-5 font-semibold text-gray-900 dark:text-white">
                  Delivery Success Rate
                </h2>
                <p className="text-4xl font-bold text-gray-900 dark:text-white">
                  {percent(successful, recipients)}
                </p>
                <p className="mt-2 text-sm text-gray-500">
                  Successful sends out of processed campaign recipients
                </p>
                <div className="mt-5 h-3 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                  <div
                    className="h-full rounded-full bg-gray-800 dark:bg-gray-200"
                    style={{
                      width: `${recipients > 0 ? Math.min(100, (successful / recipients) * 100) : 0}%`,
                    }}
                  />
                </div>
              </section>
            </section>

            <AnimatedAreaGraph
              title="Daily Campaign Creation"
              description="Campaigns created per day in the selected date range"
              data={daily.map(item => ({
                label: new Date(`${item.date}T00:00:00`).toLocaleDateString(
                  undefined,
                  { day: "2-digit", month: "short" },
                ),
                value: Number(item.total),
              }))}
            />

            <p className="mt-4 text-xs text-gray-400">
              Last updated: {lastUpdated || "—"}. Email QUEUED means accepted
              by the email queue; SENT means accepted by the configured
              provider. These figures do not prove inbox or device delivery.
            </p>
          </>
        ) : (
          !error && (
            <EmptyState
              title="No analytics data available"
              description="No campaign or delivery records were returned for this date range."
              className="bg-card"
            />
          )
        )}
    </PageContainer>
  );
}
