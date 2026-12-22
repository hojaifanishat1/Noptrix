"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";
import { DataTable } from "@/components/tables";

type Status = "ACTIVE" | "INACTIVE";
type DiscountType = "PERCENTAGE" | "FIXED";
type TargetType = "ALL" | "PRODUCTS" | "CATEGORIES";

type Discount = {
  _id: string;
  name: string;
  description?: string;
  type: DiscountType;
  value: number;
  minimumOrderAmount: number;
  maximumDiscountAmount?: number | null;
  targetType: TargetType;
  productIds: string[];
  categoryIds: string[];
  startsAt: string;
  endsAt?: string | null;
  usageLimit?: number | null;
  usageCount: number;
  priority: number;
  status: Status;
  createdAt?: string;
};

type DiscountForm = {
  name: string;
  description: string;
  type: DiscountType;
  value: string;
  minimumOrderAmount: string;
  maximumDiscountAmount: string;
  targetType: TargetType;
  productIds: string;
  categoryIds: string;
  startsAt: string;
  endsAt: string;
  usageLimit: string;
  priority: string;
  status: Status;
};

type ListResponse = {
  success: boolean;
  data: Discount[];
  pagination?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

const EMPTY_FORM: DiscountForm = {
  name: "",
  description: "",
  type: "PERCENTAGE",
  value: "",
  minimumOrderAmount: "0",
  maximumDiscountAmount: "",
  targetType: "ALL",
  productIds: "",
  categoryIds: "",
  startsAt: "",
  endsAt: "",
  usageLimit: "",
  priority: "0",
  status: "ACTIVE",
};

function getError(error: unknown): string {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return e.response?.data?.message || e.message || "Something went wrong.";
}

function localDate(value?: string | null) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function formatDate(value?: string | null) {
  if (!value) return "No end date";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function money(value: number) {
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value);
}

function parseIds(value: string) {
  return value
    .split(",")
    .map((id) => id.trim())
    .filter(Boolean);
}

export default function AdminDiscountsPage() {
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [form, setForm] = useState<DiscountForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status>("ALL");
  const [typeFilter, setTypeFilter] = useState<"ALL" | DiscountType>("ALL");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get<ListResponse>("/discounts", {
        params: {
          page,
          limit: 20,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
          ...(typeFilter !== "ALL" ? { type: typeFilter } : {}),
        },
      });

      setDiscounts(response.data.data || []);
      setTotal(response.data.pagination?.total ?? 0);
      setTotalPages(response.data.pagination?.totalPages ?? 1);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => {
    void loadDiscounts();
  }, [loadDiscounts]);

  function updateField<K extends keyof DiscountForm>(
    key: K,
    value: DiscountForm[K],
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

  function openEdit(discount: Discount) {
    setEditingId(discount._id);

    setForm({
      name: discount.name,
      description: discount.description || "",
      type: discount.type,
      value: String(discount.value),
      minimumOrderAmount: String(discount.minimumOrderAmount ?? 0),
      maximumDiscountAmount:
        discount.maximumDiscountAmount == null
          ? ""
          : String(discount.maximumDiscountAmount),
      targetType: discount.targetType,
      productIds: (discount.productIds || []).join(", "),
      categoryIds: (discount.categoryIds || []).join(", "),
      startsAt: localDate(discount.startsAt),
      endsAt: localDate(discount.endsAt),
      usageLimit:
        discount.usageLimit == null ? "" : String(discount.usageLimit),
      priority: String(discount.priority ?? 0),
      status: discount.status,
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

    const value = Number(form.value);
    const minimumOrderAmount = Number(form.minimumOrderAmount || 0);
    const maximumDiscountAmount =
      form.maximumDiscountAmount.trim() === ""
        ? null
        : Number(form.maximumDiscountAmount);

    const usageLimit =
      form.usageLimit.trim() === "" ? null : Number(form.usageLimit);

    const priority = Number(form.priority || 0);

    if (!form.name.trim() || form.name.trim().length < 2) {
      setError("Discount name must contain at least 2 characters.");
      setSaving(false);
      return;
    }

    if (!Number.isFinite(value) || value <= 0) {
      setError("Enter a valid positive discount value.");
      setSaving(false);
      return;
    }

    if (form.type === "PERCENTAGE" && value > 100) {
      setError("Percentage discount cannot exceed 100%.");
      setSaving(false);
      return;
    }

    if (!form.startsAt) {
      setError("Start date is required.");
      setSaving(false);
      return;
    }

    const startsAt = new Date(form.startsAt);
    const endsAt = form.endsAt ? new Date(form.endsAt) : null;

    if (endsAt && endsAt <= startsAt) {
      setError("End date must be after start date.");
      setSaving(false);
      return;
    }

    if (!Number.isFinite(minimumOrderAmount) || minimumOrderAmount < 0) {
      setError("Minimum order amount cannot be negative.");
      setSaving(false);
      return;
    }

    if (
      maximumDiscountAmount !== null &&
      (!Number.isFinite(maximumDiscountAmount) || maximumDiscountAmount < 0)
    ) {
      setError("Maximum discount must be zero or a positive number.");
      setSaving(false);
      return;
    }

    if (
      usageLimit !== null &&
      (!Number.isInteger(usageLimit) || usageLimit <= 0)
    ) {
      setError("Usage limit must be a positive whole number.");
      setSaving(false);
      return;
    }

    if (!Number.isInteger(priority)) {
      setError("Priority must be a whole number.");
      setSaving(false);
      return;
    }

    const productIds = parseIds(form.productIds);
    const categoryIds = parseIds(form.categoryIds);

    const objectIdPattern = /^[a-f\d]{24}$/i;

    if (productIds.some((id) => !objectIdPattern.test(id))) {
      setError("One or more Product IDs are invalid.");
      setSaving(false);
      return;
    }

    if (categoryIds.some((id) => !objectIdPattern.test(id))) {
      setError("One or more Category IDs are invalid.");
      setSaving(false);
      return;
    }

    if (form.targetType === "PRODUCTS" && productIds.length === 0) {
      setError("Enter at least one Product ID.");
      setSaving(false);
      return;
    }

    if (form.targetType === "CATEGORIES" && categoryIds.length === 0) {
      setError("Enter at least one Category ID.");
      setSaving(false);
      return;
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      type: form.type,
      value,
      minimumOrderAmount,
      maximumDiscountAmount,
      targetType: form.targetType,
      productIds: form.targetType === "PRODUCTS" ? productIds : [],
      categoryIds: form.targetType === "CATEGORIES" ? categoryIds : [],
      startsAt: startsAt.toISOString(),
      endsAt: endsAt ? endsAt.toISOString() : null,
      usageLimit,
      priority,
      status: form.status,
    };

    try {
      if (editingId) {
        await apiClient.patch(`/discounts/${editingId}`, payload);
        setNotice("Discount updated successfully.");
      } else {
        await apiClient.post("/discounts", payload);
        setNotice("Discount created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);

      await loadDiscounts();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function toggleStatus(discount: Discount) {
    const nextStatus: Status =
      discount.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";

    if (
      !window.confirm(
        `${nextStatus === "ACTIVE" ? "Activate" : "Deactivate"} "${discount.name}"?`,
      )
    ) {
      return;
    }

    setBusyId(discount._id);
    setError("");
    setNotice("");

    try {
      await apiClient.patch(`/discounts/${discount._id}`, {
        status: nextStatus,
      });

      setNotice(`Discount is now ${nextStatus}.`);
      await loadDiscounts();
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteDiscount(discount: Discount) {
    if (
      !window.confirm(
        `Permanently delete "${discount.name}"? This action cannot be undone.`,
      )
    ) {
      return;
    }

    setBusyId(discount._id);
    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/discounts/${discount._id}`);
      setNotice("Discount deleted successfully.");

      if (discounts.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadDiscounts();
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = discounts.filter(
    (item) => item.status === "ACTIVE",
  ).length;

  const inactiveCount = discounts.filter(
    (item) => item.status === "INACTIVE",
  ).length;

  const totalUsage = discounts.reduce(
    (sum, item) => sum + (item.usageCount || 0),
    0,
  );

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Discount Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage automatic product, category and store discounts.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          + Create Discount
        </button>
      </div>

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
        <StatCard label="Total Discounts" value={total} />
        <StatCard label="Active on This Page" value={activeCount} />
        <StatCard label="Inactive on This Page" value={inactiveCount} />
        <StatCard label="Usage on This Page" value={totalUsage} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 md:flex-row">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search discount name..."
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-slate-500"
          />

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value as "ALL" | Status);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </select>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value as "ALL" | DiscountType);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All discount types</option>
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED">Fixed amount</option>
          </select>

          <button
            type="button"
            onClick={() => void loadDiscounts()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading discounts...
          </div>
        ) : discounts.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium text-slate-700">No discounts found</p>
            <p className="mt-1 text-sm text-slate-500">
              Create a discount or change your filters.
            </p>
          </div>
        ) : (
          <>
            <DataTable
              data={discounts}
              getRowKey={(discount, index) =>
                String(
                  ("_id" in discount ? discount._id : undefined) ??
                    ("id" in discount ? discount.id : undefined) ??
                    index,
                )
              }
              columns={[
                {
                  key: "discount",
                  header: "Discount",
                  cell: (discount) => (
                    <div>
                      <p className="font-semibold text-slate-900">
                        {discount.name}
                      </p>
                      <p className="mt-1 max-w-[200px] truncate text-xs text-slate-500">
                        {discount.description || "No description"}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        Priority: {discount.priority}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "value",
                  header: "Value",
                  cell: (discount) => (
                    <div className="font-semibold text-slate-800">
                      {discount.type === "PERCENTAGE"
                        ? `${discount.value}%`
                        : money(discount.value)}
                      {discount.maximumDiscountAmount != null && (
                        <p className="mt-1 text-xs font-normal text-slate-500">
                          Max {money(discount.maximumDiscountAmount)}
                        </p>
                      )}
                    </div>
                  ),
                },
                {
                  key: "target",
                  header: "Target",
                  cell: (discount) => (
                    <span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700">
                        {discount.targetType}
                      </span>
                    </span>
                  ),
                },
                {
                  key: "minimum",
                  header: "Minimum Order",
                  cell: (discount) => money(discount.minimumOrderAmount ?? 0),
                },
                {
                  key: "usage",
                  header: "Usage",
                  cell: (discount) => (
                    <div>
                      <p className="font-medium text-slate-800">
                        {discount.usageCount ?? 0}
                        {discount.usageLimit != null
                          ? ` / ${discount.usageLimit}`
                          : " / Unlimited"}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "validity",
                  header: "Validity",
                  cell: (discount) => (
                    <div className="text-xs text-slate-600">
                      <p>From: {formatDate(discount.startsAt)}</p>
                      <p className="mt-1">
                        Until: {formatDate(discount.endsAt)}
                      </p>
                    </div>
                  ),
                },
                {
                  key: "status",
                  header: "Status",
                  cell: (discount) => (
                    <span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          discount.status === "ACTIVE"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {discount.status}
                      </span>
                    </span>
                  ),
                },
                {
                  key: "actions",
                  header: "Actions",
                  headerClassName: "text-right",
                  cell: (discount) => (
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => openEdit(discount)}
                        className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                      >
                        Edit
                      </button>

                      <button
                        type="button"
                        disabled={busyId === discount._id}
                        onClick={() => void toggleStatus(discount)}
                        className="rounded-md border border-amber-300 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                      >
                        {discount.status === "ACTIVE"
                          ? "Deactivate"
                          : "Activate"}
                      </button>

                      <button
                        type="button"
                        disabled={busyId === discount._id}
                        onClick={() => void deleteDiscount(discount)}
                        className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  ),
                },
              ]}
            />

            <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 text-sm sm:flex-row sm:items-center">
              <p className="text-slate-500">
                {total} discount(s) · Page {page} of {totalPages}
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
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
                  {editingId ? "Edit Discount" : "Create Discount"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure discount rules, targets and validity.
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
                  Discount Name *
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="Summer Sale"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField("status", event.target.value as Status)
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
                    rows={2}
                    maxLength={1000}
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Describe this discount..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Discount Type *
                  <select
                    value={form.type}
                    onChange={(event) =>
                      updateField("type", event.target.value as DiscountType)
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
                    max={form.type === "PERCENTAGE" ? 100 : undefined}
                    step="0.01"
                    value={form.value}
                    onChange={(event) =>
                      updateField("value", event.target.value)
                    }
                    placeholder={form.type === "PERCENTAGE" ? "15" : "50"}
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
                    onChange={(event) =>
                      updateField("minimumOrderAmount", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Maximum Discount Amount
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.maximumDiscountAmount}
                    onChange={(event) =>
                      updateField("maximumDiscountAmount", event.target.value)
                    }
                    placeholder="No maximum"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Target Type *
                  <select
                    value={form.targetType}
                    onChange={(event) =>
                      updateField(
                        "targetType",
                        event.target.value as TargetType,
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                  >
                    <option value="ALL">All Products</option>
                    <option value="PRODUCTS">Selected Products</option>
                    <option value="CATEGORIES">Selected Categories</option>
                  </select>
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Total Usage Limit
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.usageLimit}
                    onChange={(event) =>
                      updateField("usageLimit", event.target.value)
                    }
                    placeholder="Unlimited"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                {form.targetType === "PRODUCTS" && (
                  <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                    Product IDs *
                    <input
                      required
                      value={form.productIds}
                      onChange={(event) =>
                        updateField("productIds", event.target.value)
                      }
                      placeholder="24-character IDs separated by commas"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <span className="block text-xs font-normal text-slate-500">
                      Enter product MongoDB IDs separated by commas.
                    </span>
                  </label>
                )}

                {form.targetType === "CATEGORIES" && (
                  <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                    Category IDs *
                    <input
                      required
                      value={form.categoryIds}
                      onChange={(event) =>
                        updateField("categoryIds", event.target.value)
                      }
                      placeholder="24-character IDs separated by commas"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2"
                    />
                    <span className="block text-xs font-normal text-slate-500">
                      Enter category MongoDB IDs separated by commas.
                    </span>
                  </label>
                )}

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Priority
                  <input
                    type="number"
                    step="1"
                    value={form.priority}
                    onChange={(event) =>
                      updateField("priority", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <span className="block text-xs font-normal text-slate-500">
                    Higher priority discounts appear first.
                  </span>
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Starts At *
                  <input
                    required
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(event) =>
                      updateField("startsAt", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700">
                  Ends At
                  <input
                    type="datetime-local"
                    value={form.endsAt}
                    onChange={(event) =>
                      updateField("endsAt", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <span className="block text-xs font-normal text-slate-500">
                    Leave empty for no expiry date.
                  </span>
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
                      : "Create Discount"}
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
