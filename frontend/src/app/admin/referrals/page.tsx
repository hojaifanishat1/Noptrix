"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useState } from "react";
import {
  RefreshCw,
  Search,
  Users,
  CheckCircle2,
  Clock3,
  Copy,
} from "lucide-react";
import apiClient from "@/services/api/client";

type ReferralStatus = "PENDING" | "QUALIFIED" | "REWARDED" | "REJECTED";

interface Customer {
  _id: string;
  name?: string;
  email?: string;
  phone?: string;
  status?: string;
}

interface Referral {
  _id: string;
  referrerId: Customer | string;
  referredUserId: Customer | string;
  referralCode: string;
  status: ReferralStatus;
  qualifiedAt?: string;
  rewardedAt?: string;
  createdAt: string;
}

interface ReferralCode {
  _id: string;
  code: string;
  isActive: boolean;
  referrerId: Customer | string;
  createdAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface Summary {
  total: number;
  pending: number;
  qualified: number;
  rewarded: number;
  rejected: number;
  activeCodes: number;
  inactiveCodes: number;
}

const emptySummary: Summary = {
  total: 0,
  pending: 0,
  qualified: 0,
  rewarded: 0,
  rejected: 0,
  activeCodes: 0,
  inactiveCodes: 0,
};

function getError(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response as {
      data?: { message?: string };
    };
    return response.data?.message || "Request failed.";
  }
  return error instanceof Error ? error.message : "Something went wrong.";
}

function customerName(value: Customer | string | undefined) {
  if (!value) return "Unknown customer";
  if (typeof value === "string") return value;
  return value.name || value.email || value._id;
}

function customerContact(value: Customer | string | undefined) {
  if (!value || typeof value === "string") return "";
  return value.email || value.phone || "";
}

function dateLabel(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

const statusClass: Record<ReferralStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  QUALIFIED: "bg-blue-100 text-blue-800",
  REWARDED: "bg-green-100 text-green-800",
  REJECTED: "bg-red-100 text-red-800",
};

export default function ReferralsAdminPage() {
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [codes, setCodes] = useState<ReferralCode[]>([]);
  const [tab, setTab] = useState<"referrals" | "codes">("referrals");

  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  });

  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadSummary = useCallback(async () => {
    const response = await apiClient.get("/referrals/admin/summary");
    setSummary(response.data.data || emptySummary);
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      await loadSummary();

      if (tab === "referrals") {
        const response = await apiClient.get("/referrals/admin/referrals", {
          params: {
            page,
            limit: 20,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(status ? { status } : {}),
          },
        });

        setReferrals(response.data.data || []);
        setPagination(
          response.data.pagination || {
            page,
            limit: 20,
            total: 0,
            totalPages: 0,
          },
        );
      } else {
        const response = await apiClient.get("/referrals/admin/codes", {
          params: {
            page,
            limit: 20,
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        });

        setCodes(response.data.data || []);
        setPagination(
          response.data.pagination || {
            page,
            limit: 20,
            total: 0,
            totalPages: 0,
          },
        );
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [loadSummary, tab, page, search, status]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function updateReferral(
    referral: Referral,
    nextStatus: "QUALIFIED" | "REJECTED",
  ) {
    const action = nextStatus === "QUALIFIED" ? "qualify" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this referral?`)) {
      return;
    }

    setUpdatingId(referral._id);
    setError("");
    setSuccess("");

    try {
      await apiClient.patch(
        `/referrals/admin/referrals/${referral._id}/status`,
        { status: nextStatus },
      );
      setSuccess(`Referral ${action}d successfully.`);
      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setUpdatingId("");
    }
  }

  async function toggleCode(code: ReferralCode) {
    const nextActive = !code.isActive;

    if (
      !window.confirm(
        `${nextActive ? "Activate" : "Deactivate"} referral code ${code.code}?`,
      )
    )
      return;

    setUpdatingId(code._id);
    setError("");
    setSuccess("");

    try {
      await apiClient.patch(`/referrals/admin/codes/${code._id}/status`, {
        isActive: nextActive,
      });
      setSuccess(`Referral code ${nextActive ? "activated" : "deactivated"}.`);
      await loadData();
    } catch (err) {
      setError(getError(err));
    } finally {
      setUpdatingId("");
    }
  }

  async function copyCode(code: string) {
    try {
      await navigator.clipboard.writeText(code);
      setSuccess("Referral code copied.");
    } catch {
      setError("Could not copy referral code.");
    }
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Referral Management
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor customer referrals, review qualification and manage referral
            codes.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {success && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Total Referrals</span>
            <Users size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold">{summary.total}</p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Pending</span>
            <Clock3 size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold text-amber-600">
            {summary.pending}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Qualified</span>
            <CheckCircle2 size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold text-blue-600">
            {summary.qualified}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <div className="flex items-center justify-between text-gray-500">
            <span className="text-sm">Rewarded</span>
            <CheckCircle2 size={19} />
          </div>
          <p className="mt-3 text-2xl font-bold text-green-600">
            {summary.rewarded}
          </p>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Active Referral Codes</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {summary.activeCodes}
          </p>
        </div>
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Inactive Referral Codes</p>
          <p className="mt-2 text-2xl font-bold">{summary.inactiveCodes}</p>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border bg-white">
        <div className="flex flex-col gap-3 border-b p-4 md:flex-row md:items-center md:justify-between">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                setTab("referrals");
                setPage(1);
                setStatus("");
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                tab === "referrals"
                  ? "bg-black text-white"
                  : "border hover:bg-gray-50"
              }`}
            >
              Referrals
            </button>
            <button
              type="button"
              onClick={() => {
                setTab("codes");
                setPage(1);
                setStatus("");
              }}
              className={`rounded-lg px-4 py-2 text-sm font-semibold ${
                tab === "codes"
                  ? "bg-black text-white"
                  : "border hover:bg-gray-50"
              }`}
            >
              Referral Codes
            </button>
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
                placeholder="Search customer or code..."
                className="w-full rounded-lg border py-2 pl-9 pr-3 text-sm sm:w-64"
              />
            </div>

            {tab === "referrals" && (
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value);
                  setPage(1);
                }}
                className="rounded-lg border px-3 py-2 text-sm"
              >
                <option value="">All statuses</option>
                <option value="PENDING">Pending</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="REWARDED">Rewarded</option>
                <option value="REJECTED">Rejected</option>
              </select>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          {tab === "referrals" ? (
            <DataTable
              data={referrals}
              getRowKey={(referral, rowIndex) =>
                String(referral._id ?? rowIndex)
              }
              loading={loading}
              className="min-w-[950px]"
              columns={[
                {
                  key: "column-1",
                  header: "Referrer",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>
                      <p className="font-semibold">
                        {customerName(referral.referrerId)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {customerContact(referral.referrerId)}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "column-2",
                  header: "Referred Customer",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>
                      <p className="font-semibold">
                        {customerName(referral.referredUserId)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {customerContact(referral.referredUserId)}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "column-3",
                  header: "Referral Code",
                  className: "px-4 py-4 font-mono font-semibold",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>{referral.referralCode}</div>
                  ),
                },
                {
                  key: "column-4",
                  header: "Applied",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>{dateLabel(referral.createdAt)}</div>
                  ),
                },
                {
                  key: "column-5",
                  header: "Status",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass[referral.status]}`}
                      >
                        {referral.status}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "column-6",
                  header: "Actions",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (referral, rowIndex) => (
                    <div>
                      {referral.status === "PENDING" ? (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={!!updatingId}
                            onClick={() =>
                              void updateReferral(referral, "QUALIFIED")
                            }
                            className="rounded-md bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                          >
                            Qualify
                          </button>
                          <button
                            type="button"
                            disabled={!!updatingId}
                            onClick={() =>
                              void updateReferral(referral, "REJECTED")
                            }
                            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">
                          No actions
                        </span>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          ) : (
            <DataTable
              data={codes}
              getRowKey={(code, rowIndex) => String(code._id ?? rowIndex)}
              loading={loading}
              className="min-w-[750px]"
              columns={[
                {
                  key: "column-1",
                  header: "Referral Code",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (code, rowIndex) => (
                    <div>
                      <div className="flex items-center gap-2 font-mono font-semibold">
                        {code.code}
                        <button
                          type="button"
                          onClick={() => void copyCode(code.code)}
                          title="Copy code"
                          className="text-gray-400 hover:text-black"
                        >
                          <Copy size={15} />
                        </button>
                      </div>
                    </div>
                  ),
                },
                {
                  key: "column-2",
                  header: "Customer",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (code, rowIndex) => (
                    <div>
                      <p className="font-semibold">
                        {customerName(code.referrerId)}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {customerContact(code.referrerId)}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "column-3",
                  header: "Created",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (code, rowIndex) => (
                    <div>{dateLabel(code.createdAt)}</div>
                  ),
                },
                {
                  key: "column-4",
                  header: "Status",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (code, rowIndex) => (
                    <div>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${code.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}
                      >
                        {code.isActive ? "ACTIVE" : "INACTIVE"}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "column-5",
                  header: "Actions",
                  className: "px-4 py-4",
                  headerClassName: "px-4 py-3",
                  cell: (code, rowIndex) => (
                    <div>
                      <button
                        type="button"
                        disabled={!!updatingId}
                        onClick={() => void toggleCode(code)}
                        className="rounded-md border px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50"
                      >
                        {updatingId === code._id
                          ? "Updating..."
                          : code.isActive
                            ? "Deactivate"
                            : "Activate"}
                      </button>
                    </div>
                  ),
                },
              ]}
            />
          )}
        </div>

        <div className="flex flex-col justify-between gap-3 border-t p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-gray-500">
            Page {pagination.page} of {Math.max(pagination.totalPages, 1)} ·{" "}
            {pagination.total} records
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
