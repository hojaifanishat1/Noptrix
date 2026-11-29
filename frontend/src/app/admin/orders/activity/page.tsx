"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Activity,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  Search,
  ShieldCheck,
  Package,
} from "lucide-react";

import {
  activityLogsApi,
  type ActivityLog,
  type ActivityLogPagination,
  type ActivityActorType,
} from "@/services/api/activity-logs.api";

const PAGE_SIZE = 20;

type Filters = {
  search: string;
  actorType: string;
  action: string;
  from: string;
  to: string;
};

const initialFilters: Filters = {
  search: "",
  actorType: "",
  action: "",
  from: "",
  to: "",
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";

function dateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "medium",
  }).format(date);
}

function shortId(value?: string) {
  if (!value) return "—";
  return value.length > 20 ? `${value.slice(0, 20)}…` : value;
}

function actorStyle(actor: ActivityActorType) {
  const styles: Record<ActivityActorType, string> = {
    OWNER: "bg-violet-100 text-violet-800",
    ADMIN: "bg-blue-100 text-blue-800",
    EMPLOYEE: "bg-indigo-100 text-indigo-800",
    SELLER: "bg-amber-100 text-amber-800",
    RIDER: "bg-orange-100 text-orange-800",
    USER: "bg-emerald-100 text-emerald-800",
    SYSTEM: "bg-slate-100 text-slate-700",
  };

  return styles[actor] || styles.SYSTEM;
}

function actionStyle(action: string) {
  const value = action.toUpperCase();

  if (value.includes("CANCEL") || value.includes("FAIL")) {
    return "bg-rose-100 text-rose-800";
  }

  if (value.includes("CREATE") || value.includes("CONFIRM") || value.includes("DELIVER")) {
    return "bg-emerald-100 text-emerald-800";
  }

  if (value.includes("UPDATE") || value.includes("STATUS")) {
    return "bg-amber-100 text-amber-800";
  }

  return "bg-slate-100 text-slate-700";
}

export default function OrderActivityPage() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [pagination, setPagination] =
    useState<ActivityLogPagination | null>(null);

  const [filters, setFilters] = useState<Filters>(initialFilters);
  const [applied, setApplied] = useState<Filters>(initialFilters);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<ActivityLog | null>(null);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await activityLogsApi.getAll({
        page,
        limit: PAGE_SIZE,
        activityType: "ORDER",
        sortOrder: "desc",
        ...(applied.actorType
          ? { actorType: applied.actorType as ActivityActorType }
          : {}),
        ...(applied.action.trim()
          ? { action: applied.action.trim() }
          : {}),
        ...(applied.search.trim()
          ? { resourceId: applied.search.trim() }
          : {}),
        ...(applied.from
          ? { from: new Date(`${applied.from}T00:00:00`).toISOString() }
          : {}),
        ...(applied.to
          ? { to: new Date(`${applied.to}T23:59:59.999`).toISOString() }
          : {}),
      });

      setLogs(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setLogs([]);
      setPagination(null);
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load order activity.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, applied]);

  useEffect(() => {
    void loadActivity();
  }, [loadActivity]);

  function applyFilters(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (filters.from && filters.to && filters.from > filters.to) {
      setError("From date cannot be later than To date.");
      return;
    }

    setPage(1);
    setApplied({ ...filters });
  }

  function resetFilters() {
    setFilters(initialFilters);
    setApplied(initialFilters);
    setPage(1);
    setError("");
  }

  const updateFilter = (key: keyof Filters, value: string) => {
    setFilters((current) => ({ ...current, [key]: value }));
  };

  return (
    <main className="min-h-screen space-y-6 bg-slate-50 p-4 sm:p-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-blue-600 p-3 text-white">
            <Activity className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-950">
              Order Activity
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              Track recorded order events, status changes and administrative actions.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadActivity()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Total matching events</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {pagination?.total ?? 0}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Events on this page</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {logs.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <p className="text-sm text-slate-500">Current page</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">
            {pagination
              ? `${pagination.page} / ${Math.max(1, pagination.totalPages)}`
              : "—"}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="mb-4 flex items-center gap-2">
          <Search className="h-5 w-5 text-slate-600" />
          <h2 className="font-semibold text-slate-900">Filter order activity</h2>
        </div>

        <form onSubmit={applyFilters} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <label className="text-sm font-medium text-slate-700">
              Order ID / Resource ID
              <input
                value={filters.search}
                onChange={(e) => updateFilter("search", e.target.value)}
                placeholder="Enter order resource ID"
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              Actor type
              <select
                value={filters.actorType}
                onChange={(e) => updateFilter("actorType", e.target.value)}
                className={`mt-1.5 ${inputClass}`}
              >
                <option value="">All actors</option>
                {["OWNER", "ADMIN", "EMPLOYEE", "SELLER", "RIDER", "USER", "SYSTEM"].map((value) => (
                  <option key={value} value={value}>{value}</option>
                ))}
              </select>
            </label>

            <label className="text-sm font-medium text-slate-700">
              Action
              <input
                value={filters.action}
                onChange={(e) => updateFilter("action", e.target.value)}
                placeholder="e.g. STATUS_CHANGED"
                maxLength={150}
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              From date
              <input
                type="date"
                value={filters.from}
                onChange={(e) => updateFilter("from", e.target.value)}
                className={`mt-1.5 ${inputClass}`}
              />
            </label>

            <label className="text-sm font-medium text-slate-700">
              To date
              <input
                type="date"
                value={filters.to}
                onChange={(e) => updateFilter("to", e.target.value)}
                className={`mt-1.5 ${inputClass}`}
              />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              Apply filters
            </button>
            <button
              type="button"
              onClick={resetFilters}
              disabled={loading}
              className="rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>
        </form>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">Activity timeline</h2>
            <p className="mt-1 text-xs text-slate-500">
              Newest recorded events appear first.
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-slate-400" />
        </div>

        {loading ? (
          <div className="flex min-h-52 items-center justify-center gap-2 text-slate-500">
            <RefreshCw className="h-5 w-5 animate-spin" />
            Loading order activity...
          </div>
        ) : logs.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-5 text-center">
            <Package className="h-10 w-10 text-slate-300" />
            <p className="mt-3 font-semibold text-slate-800">
              No order activity records found
            </p>
            <p className="mt-1 max-w-lg text-sm text-slate-500">
              There are no matching ORDER activity records in the activity log.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {logs.map((log) => (
              <article key={log._id || log.id} className="p-4 sm:p-5">
                <div className="flex gap-3">
                  <div className="mt-1 rounded-full bg-blue-50 p-2 text-blue-600">
                    <Activity className="h-4 w-4" />
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${actorStyle(log.actorType)}`}>
                        {log.actorType}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${actionStyle(log.action)}`}>
                        {log.action}
                      </span>
                      <span className="text-xs text-slate-400">
                        {log.actorRole || "Role not recorded"}
                      </span>
                    </div>

                    <p className="mt-2 break-words text-sm font-medium text-slate-900">
                      {log.description}
                    </p>

                    <div className="mt-3 grid gap-2 text-xs text-slate-500 sm:grid-cols-2 lg:grid-cols-3">
                      <p>
                        <span className="font-semibold text-slate-700">Resource:</span>{" "}
                        {log.resource || "—"}
                      </p>
                      <p className="break-all">
                        <span className="font-semibold text-slate-700">Resource ID:</span>{" "}
                        {shortId(log.resourceId)}
                      </p>
                      <p className="break-all">
                        <span className="font-semibold text-slate-700">Actor ID:</span>{" "}
                        {shortId(log.actorId)}
                      </p>
                    </div>

                    <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-400">
                      <Clock3 className="h-3.5 w-3.5" />
                      {dateTime(log.createdAt)}
                    </p>

                    <button
                      type="button"
                      onClick={() => setSelected(log)}
                      className="mt-3 text-xs font-semibold text-blue-700 hover:underline"
                    >
                      View event details
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 p-4">
            <p className="text-xs text-slate-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} events
            </p>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((value) => value + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>

      <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
        <CalendarDays className="mt-0.5 h-4 w-4 shrink-0" />
        This page is read-only and displays events already recorded by the backend Activity Logs system.
      </p>

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-label="Order activity details"
            className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-bold text-slate-900">
                Event details
              </h2>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm"
              >
                Close
              </button>
            </div>

            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              {[
                ["Description", selected.description],
                ["Action", selected.action],
                ["Actor type", selected.actorType],
                ["Actor role", selected.actorRole],
                ["Actor ID", selected.actorId],
                ["Resource", selected.resource],
                ["Resource ID", selected.resourceId],
                ["Request ID", selected.requestId],
                ["Method", selected.method],
                ["Path", selected.path],
                ["IP address", selected.ipAddress],
                ["Created at", dateTime(selected.createdAt)],
              ].map(([label, value]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-xs font-semibold uppercase text-slate-400">
                    {label}
                  </dt>
                  <dd className="mt-1 break-all text-sm text-slate-800">
                    {value || "—"}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="mt-5">
              <h3 className="mb-2 text-sm font-semibold text-slate-700">
                Metadata
              </h3>
              <pre className="max-h-64 overflow-auto rounded-lg bg-slate-950 p-4 text-xs text-slate-100">
                {JSON.stringify(selected.metadata || {}, null, 2)}
              </pre>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
