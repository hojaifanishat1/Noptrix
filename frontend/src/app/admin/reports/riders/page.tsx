"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bike,
  Users,
  Activity,
  CheckCircle2,
  Clock,
  Download,
  RefreshCw,
} from "lucide-react";
import { ridersApi, type Rider } from "@/services/api/riders.api";

const PAGE_SIZE = 100;

function Stat({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: number;
  icon: typeof Users;
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <div className="flex items-center justify-between text-sm text-gray-500">
        {label}
        <Icon className="h-5 w-5 text-blue-600" />
      </div>
      <p className="mt-3 text-2xl font-bold text-gray-900 dark:text-white">
        {value.toLocaleString()}
      </p>
    </div>
  );
}

function Breakdown({
  title,
  values,
}: {
  title: string;
  values: Array<[string, number]>;
}) {
  const max = Math.max(1, ...values.map(([, count]) => count));

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
      <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
        {title}
      </h2>
      {values.length === 0 ? (
        <p className="text-sm text-gray-500">No data available.</p>
      ) : (
        <div className="space-y-3">
          {values.map(([label, count]) => (
            <div key={label}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-300">
                  {label}
                </span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {count}
                </span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${(count / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

async function loadAllRiders() {
  const first = await ridersApi.list({ page: 1, limit: PAGE_SIZE });
  const all = [...first.riders];

  for (
    let page = 2;
    page <= first.pagination.totalPages && page <= 1000;
    page += 1
  ) {
    const result = await ridersApi.list({ page, limit: PAGE_SIZE });
    all.push(...result.riders);
  }

  return {
    riders: all,
    total: first.pagination.total,
    capped: first.pagination.totalPages > 1000,
  };
}

function exportCsv(riders: Rider[]) {
  const headers = [
    "Rider Code",
    "Name",
    "Email",
    "Phone",
    "Status",
    "Type",
    "Vehicle",
    "Vehicle Number",
    "Onboarding",
    "Available",
    "Joined",
  ];

  const rows = riders.map((rider) => [
    rider.riderCode,
    rider.name,
    rider.email,
    rider.phone || "",
    rider.status,
    rider.type,
    rider.vehicleType || "",
    rider.vehicleNumber || "",
    rider.onboardingStatus || "NOT_STARTED",
    rider.isAvailable ? "Yes" : "No",
    rider.joinedAt || rider.createdAt || "",
  ]);

  const csv = [headers, ...rows]
    .map((row) =>
      row
        .map((value) => `"${String(value ?? "").replaceAll('"', '""')}"`)
        .join(","),
    )
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "noptrix-rider-analytics.csv";
  link.click();
  URL.revokeObjectURL(url);
}

export default function RiderAnalyticsPage() {
  const [riders, setRiders] = useState<Rider[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [capped, setCapped] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await loadAllRiders();
      setRiders(result.riders);
      setCapped(result.capped);
    } catch (err) {
      const e = err as {
        response?: { data?: { message?: string } };
        message?: string;
      };
      setError(
        e.response?.data?.message ||
          e.message ||
          "Unable to load rider analytics.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();

    return riders.filter((rider) => {
      if (status && rider.status !== status) return false;

      if (
        q &&
        ![
          rider.name,
          rider.email,
          rider.riderCode,
          rider.phone || "",
          rider.vehicleNumber || "",
        ]
          .join(" ")
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }

      return true;
    });
  }, [riders, search, status]);

  const count = (predicate: (rider: Rider) => boolean) =>
    filtered.filter(predicate).length;

  const statusBreakdown = useMemo(() => {
    const keys = [
      "ACTIVE",
      "PENDING",
      "INACTIVE",
      "SUSPENDED",
      "BLOCKED",
      "TERMINATED",
    ];

    return keys
      .map((key) => [key, count((r) => r.status === key)] as [string, number])
      .filter(([, value]) => value > 0);
  }, [filtered]);

  const typeBreakdown = useMemo(() => {
    const keys = ["INTERNAL", "CONTRACT", "FREELANCE"];

    return keys
      .map((key) => [key, count((r) => r.type === key)] as [string, number])
      .filter(([, value]) => value > 0);
  }, [filtered]);

  const vehicleBreakdown = useMemo(() => {
    const keys = ["MOTORCYCLE", "CAR", "BICYCLE", "VAN", "OTHER"];

    return keys
      .map(
        (key) => [key, count((r) => r.vehicleType === key)] as [string, number],
      )
      .filter(([, value]) => value > 0);
  }, [filtered]);

  const onboardingBreakdown = useMemo(() => {
    const keys = ["COMPLETED", "IN_PROGRESS", "NOT_STARTED"];

    return keys.map(
      (key) =>
        [key, count((r) => (r.onboardingStatus || "NOT_STARTED") === key)] as [
          string,
          number,
        ],
    );
  }, [filtered]);

  const monthlyTrend = useMemo(() => {
    const buckets = new Map<string, number>();

    for (const rider of filtered) {
      const value = rider.joinedAt || rider.createdAt;
      if (!value) continue;

      const date = new Date(value);
      if (Number.isNaN(date.getTime())) continue;

      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(
        2,
        "0",
      )}`;

      buckets.set(key, (buckets.get(key) || 0) + 1);
    }

    return Array.from(buckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-12);
  }, [filtered]);

  const maxTrend = Math.max(1, ...monthlyTrend.map(([, value]) => value));

  return (
    <main className="space-y-6 p-4 md:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Bike className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Rider Analytics
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Rider workforce, availability, onboarding and vehicle insights.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border px-3 py-2 text-sm dark:border-gray-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => exportCsv(filtered)}
            disabled={loading || filtered.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-sm text-white disabled:opacity-50"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
        </div>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {capped && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
          Rider list reached the 100,000-record loading limit. Results may be
          incomplete.
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <Stat label="Total Riders" value={filtered.length} icon={Users} />
        <Stat
          label="Active Riders"
          value={count((r) => r.status === "ACTIVE")}
          icon={Activity}
        />
        <Stat
          label="Available Riders"
          value={count((r) => r.status === "ACTIVE" && r.isAvailable)}
          icon={Bike}
        />
        <Stat
          label="Pending Riders"
          value={count((r) => r.status === "PENDING")}
          icon={Clock}
        />
        <Stat
          label="Onboarding Completed"
          value={count((r) => r.onboardingStatus === "COMPLETED")}
          icon={CheckCircle2}
        />
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
        <h2 className="mb-3 font-semibold text-gray-900 dark:text-white">
          Filters
        </h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search rider name, email, code or phone"
            className="rounded-lg border px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          />
          <select
            value={status}
            onChange={(event) => setStatus(event.target.value)}
            className="rounded-lg border bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-950 dark:text-white"
          >
            <option value="">All statuses</option>
            {[
              "PENDING",
              "ACTIVE",
              "INACTIVE",
              "SUSPENDED",
              "BLOCKED",
              "TERMINATED",
            ].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <Breakdown title="Rider Status" values={statusBreakdown} />
        <Breakdown title="Rider Type" values={typeBreakdown} />
        <Breakdown title="Vehicle Type" values={vehicleBreakdown} />
        <Breakdown title="Onboarding Status" values={onboardingBreakdown} />

        <section className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900 lg:col-span-2">
          <h2 className="mb-4 font-semibold text-gray-900 dark:text-white">
            Monthly Rider Joining Trend
          </h2>
          {monthlyTrend.length === 0 ? (
            <p className="text-sm text-gray-500">
              No joining date data available.
            </p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {monthlyTrend.map(([month, value]) => (
                <div key={month}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="text-gray-500">{month}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {value}
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className="h-full rounded-full bg-blue-600"
                      style={{ width: `${(value / maxTrend) * 100}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </section>

      <section className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="border-b border-gray-200 p-4 dark:border-gray-800">
          <h2 className="font-semibold text-gray-900 dark:text-white">
            Rider Records
          </h2>
          <p className="text-xs text-gray-500">
            {loading ? "Loading..." : `${filtered.length} matching riders`}
          </p>
        </div>
        <DataTable
          data={filtered.slice(0, 500)}
          getRowKey={(rider, rowIndex) => String(rider._id ?? rowIndex)}
          loading={loading}
          className="min-w-[850px]"
          columns={[
            {
              key: "column-1",
              header: "Rider",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => (
                <div>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {rider.name}
                  </p>
                  <p className="text-xs text-gray-500">{rider.riderCode}</p>
                </div>
              ),
            },
            {
              key: "column-2",
              header: "Type",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => <div>{rider.type}</div>,
            },
            {
              key: "column-3",
              header: "Vehicle",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => <div>{rider.vehicleType || "—"}</div>,
            },
            {
              key: "column-4",
              header: "Status",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => <div>{rider.status}</div>,
            },
            {
              key: "column-5",
              header: "Onboarding",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => (
                <div>{rider.onboardingStatus || "NOT_STARTED"}</div>
              ),
            },
            {
              key: "column-6",
              header: "Availability",
              className: "px-4 py-3",
              headerClassName: "px-4 py-3",
              cell: (rider, rowIndex) => (
                <div>
                  {rider.status === "ACTIVE"
                    ? rider.isAvailable
                      ? "Available"
                      : "Unavailable"
                    : "—"}
                </div>
              ),
            },
          ]}
        />
        {!loading && filtered.length > 500 && (
          <p className="border-t p-3 text-center text-xs text-gray-500">
            Showing first 500 records. Export CSV for all matching records.
          </p>
        )}
      </section>
    </main>
  );
}
