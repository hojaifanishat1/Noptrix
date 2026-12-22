"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";

type CouponStatus = "ACTIVE" | "INACTIVE";
type DiscountType = "PERCENTAGE" | "FIXED";

type Coupon = {
  _id: string;
  code: string;
  description?: string;
  discountType: DiscountType;
  discountValue: number;
  minimumOrderAmount: number;
  maximumDiscountAmount?: number;
  usageLimit?: number;
  usageLimitPerUser?: number;
  usageCount: number;
  startsAt: string;
  expiresAt: string;
  status: CouponStatus;
  createdAt?: string;
};

type CouponForm = {
  code: string;
  description: string;
  discountType: DiscountType;
  discountValue: string;
  minimumOrderAmount: string;
  maximumDiscountAmount: string;
  usageLimit: string;
  usageLimitPerUser: string;
  startsAt: string;
  expiresAt: string;
  status: CouponStatus;
};

type ApiListResponse = {
  success: boolean;
  data: Coupon[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const EMPTY_FORM: CouponForm = {
  code: "",
  description: "",
  discountType: "PERCENTAGE",
  discountValue: "",
  minimumOrderAmount: "0",
  maximumDiscountAmount: "",
  usageLimit: "",
  usageLimitPerUser: "",
  startsAt: "",
  expiresAt: "",
  status: "ACTIVE",
};

function getErrorMessage(error: unknown): string {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };
  return e.response?.data?.message || e.message || "Something went wrong.";
}

function toLocalDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

function money(value: number) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [form, setForm] = useState<CouponForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | CouponStatus>("ALL");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCoupons = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get<ApiListResponse>("/coupons", {
        params: {
          page,
          limit: 20,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
        },
      });

      setCoupons(response.data.data || []);
      setTotal(response.data.pagination?.total ?? 0);
      setTotalPages(response.data.pagination?.totalPages ?? 1);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadCoupons();
  }, [loadCoupons]);

  function updateField<K extends keyof CouponForm>(
    key: K,
    value: CouponForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEdit(coupon: Coupon) {
    setEditingId(coupon._id);
    setForm({
      code: coupon.code,
      description: coupon.description || "",
      discountType: coupon.discountType,
      discountValue: String(coupon.discountValue),
      minimumOrderAmount: String(coupon.minimumOrderAmount ?? 0),
      maximumDiscountAmount:
        coupon.maximumDiscountAmount === undefined
          ? ""
          : String(coupon.maximumDiscountAmount),
      usageLimit:
        coupon.usageLimit === undefined ? "" : String(coupon.usageLimit),
      usageLimitPerUser:
        coupon.usageLimitPerUser === undefined
          ? ""
          : String(coupon.usageLimitPerUser),
      startsAt: toLocalDate(coupon.startsAt),
      expiresAt: toLocalDate(coupon.expiresAt),
      status: coupon.status,
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    const discountValue = Number(form.discountValue);
    const minimumOrderAmount = Number(form.minimumOrderAmount || 0);

    if (!Number.isFinite(discountValue) || discountValue <= 0) {
      setError("Enter a valid discount value.");
      setSaving(false);
      return;
    }

    if (
      form.discountType === "PERCENTAGE" &&
      discountValue > 100
    ) {
      setError("Percentage discount cannot exceed 100%.");
      setSaving(false);
      return;
    }

    if (!form.startsAt || !form.expiresAt) {
      setError("Start date and expiry date are required.");
      setSaving(false);
      return;
    }

    const startsAt = new Date(form.startsAt);
    const expiresAt = new Date(form.expiresAt);

    if (expiresAt <= startsAt) {
      setError("Expiry date must be later than start date.");
      setSaving(false);
      return;
    }

    if (
      !Number.isFinite(minimumOrderAmount) ||
      minimumOrderAmount < 0
    ) {
      setError("Minimum order amount cannot be negative.");
      setSaving(false);
      return;
    }

    const optionalNumber = (value: string) =>
      value.trim() === "" ? undefined : Number(value);

    const maximumDiscountAmount = optionalNumber(
      form.maximumDiscountAmount,
    );
    const usageLimit = optionalNumber(form.usageLimit);
    const usageLimitPerUser = optionalNumber(form.usageLimitPerUser);

    for (const [label, value] of [
      ["Maximum discount", maximumDiscountAmount],
      ["Usage limit", usageLimit],
      ["Usage limit per user", usageLimitPerUser],
    ] as const) {
      if (
        value !== undefined &&
        (!Number.isFinite(value) ||
          value <= 0 ||
          (label !== "Maximum discount" && !Number.isInteger(value)))
      ) {
        setError(`${label} must be a valid positive number.`);
        setSaving(false);
        return;
      }
    }

    const commonPayload = {
      description: form.description.trim(),
      discountType: form.discountType,
      discountValue,
      minimumOrderAmount,
      ...(maximumDiscountAmount !== undefined
        ? { maximumDiscountAmount }
        : {}),
      ...(usageLimit !== undefined ? { usageLimit } : {}),
      ...(usageLimitPerUser !== undefined
        ? { usageLimitPerUser }
        : {}),
      startsAt: startsAt.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: form.status,
    };

    try {
      if (editingId) {
        await apiClient.patch(`/coupons/${editingId}`, commonPayload);
        setNotice("Coupon updated successfully.");
      } else {
        await apiClient.post("/coupons", {
          ...commonPayload,
          code: form.code.trim().toUpperCase(),
        });
        setNotice("Coupon created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadCoupons();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(coupon: Coupon) {
    const nextStatus: CouponStatus =
      coupon.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    const confirmed = window.confirm(
      `${nextStatus === "ACTIVE" ? "Activate" : "Deactivate"} coupon ${coupon.code}?`,
    );
    if (!confirmed) return;

    setBusyId(coupon._id);
    setError("");
    setNotice("");

    try {
      await apiClient.patch(`/coupons/${coupon._id}`, {
        status: nextStatus,
      });
      setNotice(`Coupon ${coupon.code} is now ${nextStatus}.`);
      await loadCoupons();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCoupon(coupon: Coupon) {
    if (coupon.usageCount > 0) {
      setError(
        "This coupon has already been redeemed. Deactivate it instead of deleting.",
      );
      return;
    }

    if (!window.confirm(`Permanently delete coupon ${coupon.code}?`)) {
      return;
    }

    setBusyId(coupon._id);
    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/coupons/${coupon._id}`);
      setNotice(`Coupon ${coupon.code} deleted.`);
      await loadCoupons();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = coupons.filter((c) => c.status === "ACTIVE").length;
  const inactiveCount = coupons.filter((c) => c.status === "INACTIVE").length;
  const redeemedCount = coupons.reduce((sum, c) => sum + c.usageCount, 0);

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col justify-between gap-4 rounded-2xl border border-border bg-gradient-to-r from-card to-primary/[0.035] p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
            Marketing / Offers
          </p>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Coupons Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage promotional coupon codes.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition hover:opacity-90"
        >
          + Create Coupon
        </button>
      </header>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Coupons" value={total} />
        <StatCard label="Active on This Page" value={activeCount} />
        <StatCard label="Inactive on This Page" value={inactiveCount} />
        <StatCard label="Redemptions on This Page" value={redeemedCount} />
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-col gap-3 md:flex-row">
          <input
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search coupon code or description..."
            className="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary focus:ring-2 focus:ring-primary/10"
          />

          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value as "ALL" | CouponStatus);
              setPage(1);
            }}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <button
            type="button"
            onClick={() => void loadCoupons()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading coupons...
          </div>
        ) : coupons.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium text-slate-700">No coupons found</p>
            <p className="mt-1 text-sm text-slate-500">
              Create a coupon or change your search filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <DataTable
                columns={[
                  {
                    key: "coupon",
                    header: "Coupon",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return (
                        <>
                          <p className="font-bold tracking-wide text-slate-900">
                            {coupon.code}
                          </p>
                          <p className="mt-1 max-w-[220px] truncate text-xs text-slate-500">
                            {coupon.description || "No description"}
                          </p>
                        </>
                      );
                    },
                  },
                  {
                    key: "discount",
                    header: "Discount",
                    className: "px-3 py-4 font-semibold text-slate-800",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return (
                        <>
                          {coupon.discountType === "PERCENTAGE"
                            ? `${coupon.discountValue}%`
                            : money(coupon.discountValue)}
                          {coupon.maximumDiscountAmount !== undefined && (
                            <p className="mt-1 text-xs font-normal text-slate-500">
                              Max {money(coupon.maximumDiscountAmount)}
                            </p>
                          )}
                        </>
                      );
                    },
                  },
                  {
                    key: "minimum-order",
                    header: "Minimum Order",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return <>{money(coupon.minimumOrderAmount)}</>;
                    },
                  },
                  {
                    key: "usage",
                    header: "Usage",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return (
                        <>
                          <p className="font-medium text-slate-800">
                            {coupon.usageCount}
                            {coupon.usageLimit !== undefined
                              ? ` / ${coupon.usageLimit}`
                              : " / Unlimited"}
                          </p>
                          {coupon.usageLimitPerUser !== undefined && (
                            <p className="mt-1 text-xs text-slate-500">
                              {coupon.usageLimitPerUser} per user
                            </p>
                          )}
                        </>
                      );
                    },
                  },
                  {
                    key: "validity",
                    header: "Validity",
                    className: "px-3 py-4 text-xs text-slate-600",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return (
                        <>
                          <p>From: {formatDate(coupon.startsAt)}</p>
                          <p className="mt-1">
                            Until: {formatDate(coupon.expiresAt)}
                          </p>
                        </>
                      );
                    },
                  },
                  {
                    key: "status",
                    header: "Status",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (coupon) => {
                      return (
                        <>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              coupon.status === "ACTIVE"
                                ? "bg-emerald-100 text-emerald-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {coupon.status}
                          </span>
                        </>
                      );
                    },
                  },
                  {
                    key: "actions",
                    header: "Actions",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3 text-right",
                    cell: (coupon) => {
                      return (
                        <>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => openEdit(coupon)}
                              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              Edit
                            </button>

                            <button
                              type="button"
                              disabled={busyId === coupon._id}
                              onClick={() => void toggleStatus(coupon)}
                              className="rounded-md border border-amber-300 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                            >
                              {coupon.status === "ACTIVE"
                                ? "Deactivate"
                                : "Activate"}
                            </button>

                            <button
                              type="button"
                              disabled={
                                busyId === coupon._id || coupon.usageCount > 0
                              }
                              onClick={() => void deleteCoupon(coupon)}
                              title={
                                coupon.usageCount > 0
                                  ? "Redeemed coupons cannot be deleted"
                                  : "Delete coupon"
                              }
                              className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40"
                            >
                              Delete
                            </button>
                          </div>
                        </>
                      );
                    },
                  },
                ]}
                data={coupons}
                getRowKey={(row, index) =>
                  String(
                    (
                      row as {
                        _id?: unknown;
                        id?: unknown;
                        orderItemId?: unknown;
                      }
                    )._id ??
                      (
                        row as {
                          _id?: unknown;
                          id?: unknown;
                          orderItemId?: unknown;
                        }
                      ).id ??
                      (
                        row as {
                          _id?: unknown;
                          id?: unknown;
                          orderItemId?: unknown;
                        }
                      ).orderItemId ??
                      index,
                  )
                }

                emptyMessage="No records found."
              />
            </div>

            <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 text-sm sm:flex-row sm:items-center">
              <p className="text-slate-500">
                {total} coupon(s) · Page {page} of {totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </>
        )}
      </section>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-3 py-8">
          <div className="my-auto w-full max-w-3xl max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Coupon" : "Create Coupon"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure discount, usage limits and validity.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Coupon Code *
                  <input
                    required
                    minLength={3}
                    maxLength={50}
                    pattern="[A-Za-z0-9_-]+"
                    disabled={Boolean(editingId)}
                    value={form.code}
                    onChange={(e) =>
                      updateField("code", e.target.value.toUpperCase())
                    }
                    placeholder="SUMMER2026"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 uppercase disabled:bg-slate-100"
                  />
                  {editingId && (
                    <span className="block text-xs font-normal text-slate-500">
                      Coupon code cannot be changed after creation.
                    </span>
                  )}
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={form.status}
                    onChange={(e) =>
                      updateField("status", e.target.value as CouponStatus)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                  Description
                  <textarea
                    maxLength={500}
                    rows={2}
                    value={form.description}
                    onChange={(e) => updateField("description", e.target.value)}
                    placeholder="Describe this coupon..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Discount Type *
                  <select
                    value={form.discountType}
                    onChange={(e) =>
                      updateField("discountType", e.target.value as DiscountType)
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount</option>
                  </select>
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Discount Value *
                  <input
                    required
                    type="number"
                    min="0.01"
                    max={form.discountType === "PERCENTAGE" ? 100 : undefined}
                    step="0.01"
                    value={form.discountValue}
                    onChange={(e) => updateField("discountValue", e.target.value)}
                    placeholder={form.discountType === "PERCENTAGE" ? "10" : "25"}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Minimum Order Amount
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimumOrderAmount}
                    onChange={(e) =>
                      updateField("minimumOrderAmount", e.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Maximum Discount Amount
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.maximumDiscountAmount}
                    onChange={(e) =>
                      updateField("maximumDiscountAmount", e.target.value)
                    }
                    placeholder="Unlimited"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Total Usage Limit
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.usageLimit}
                    onChange={(e) => updateField("usageLimit", e.target.value)}
                    placeholder="Unlimited"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Usage Limit Per User
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.usageLimitPerUser}
                    onChange={(e) =>
                      updateField("usageLimitPerUser", e.target.value)
                    }
                    placeholder="Unlimited"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Starts At *
                  <input
                    required
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(e) => updateField("startsAt", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Expires At *
                  <input
                    required
                    type="datetime-local"
                    value={form.expiresAt}
                    onChange={(e) => updateField("expiresAt", e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>
              </div>

              <div className="flex flex-col-reverse justify-end gap-2 border-t border-slate-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Create Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}

function StatCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
