"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";

type PromotionType = "PERCENTAGE" | "FIXED_AMOUNT";

type PromotionStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "ACTIVE"
  | "PAUSED"
  | "EXPIRED"
  | "ARCHIVED";

type Promotion = {
  _id: string;
  title: string;
  slug: string;
  description?: string;
  type: PromotionType;
  value: number;
  currency: string;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  startsAt: string;
  endsAt: string;
  status: PromotionStatus;
  applicableProductIds: string[];
  applicableCategoryIds: string[];
  usageLimit?: number;
  usageCount: number;
  perUserLimit?: number;
  isStackable: boolean;
  createdAt: string;
};

type PromotionListResponse = {
  success: boolean;
  items: Promotion[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type FormState = {
  title: string;
  slug: string;
  description: string;
  type: PromotionType;
  value: string;
  currency: string;
  maxDiscountAmount: string;
  minOrderAmount: string;
  startsAt: string;
  endsAt: string;
  applicableProductIds: string;
  applicableCategoryIds: string;
  usageLimit: string;
  perUserLimit: string;
  isStackable: boolean;
};

const emptyForm: FormState = {
  title: "",
  slug: "",
  description: "",
  type: "PERCENTAGE",
  value: "",
  currency: "BDT",
  maxDiscountAmount: "",
  minOrderAmount: "0",
  startsAt: "",
  endsAt: "",
  applicableProductIds: "",
  applicableCategoryIds: "",
  usageLimit: "",
  perUserLimit: "",
  isStackable: false,
};

const statuses: PromotionStatus[] = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "PAUSED",
  "EXPIRED",
  "ARCHIVED",
];

function getError(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const response = (error as {
      response?: { data?: { message?: string } };
    }).response;

    return response?.data?.message || "Request failed.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

function makeSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function toDateInput(value?: string): string {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  );

  return local.toISOString().slice(0, 16);
}

function statusStyle(status: PromotionStatus): string {
  switch (status) {
    case "ACTIVE":
      return "bg-green-100 text-green-700";
    case "SCHEDULED":
      return "bg-blue-100 text-blue-700";
    case "PAUSED":
      return "bg-amber-100 text-amber-700";
    case "EXPIRED":
      return "bg-red-100 text-red-700";
    case "ARCHIVED":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-gray-100 text-gray-700";
  }
}

function splitIds(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function PromotionsPage() {
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const loadPromotions = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiClient.get<PromotionListResponse>(
        "/promotions",
        {
          params: {
            page,
            limit: 20,
            search: search || undefined,
            status: statusFilter || undefined,
            type: typeFilter || undefined,
          },
        },
      );

      const result = response.data;

      setPromotions(result.items || []);
      setTotal(result.pagination?.total || 0);
      setTotalPages(result.pagination?.totalPages || 1);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, typeFilter]);

  useEffect(() => {
    void loadPromotions();
  }, [loadPromotions]);

  function updateField<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function openCreate() {
    setEditingId(null);
    setForm(emptyForm);
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(promotion: Promotion) {
    setEditingId(promotion._id);

    setForm({
      title: promotion.title,
      slug: promotion.slug,
      description: promotion.description || "",
      type: promotion.type,
      value: String(promotion.value),
      currency: promotion.currency || "BDT",
      maxDiscountAmount:
        promotion.maxDiscountAmount !== undefined
          ? String(promotion.maxDiscountAmount)
          : "",
      minOrderAmount: String(promotion.minOrderAmount ?? 0),
      startsAt: toDateInput(promotion.startsAt),
      endsAt: toDateInput(promotion.endsAt),
      applicableProductIds:
        promotion.applicableProductIds?.join(", ") || "",
      applicableCategoryIds:
        promotion.applicableCategoryIds?.join(", ") || "",
      usageLimit:
        promotion.usageLimit !== undefined
          ? String(promotion.usageLimit)
          : "",
      perUserLimit:
        promotion.perUserLimit !== undefined
          ? String(promotion.perUserLimit)
          : "",
      isStackable: promotion.isStackable,
    });

    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    try {
      setSaving(true);
      setError("");
      setSuccess("");

      const payload = {
        title: form.title.trim(),
        slug: form.slug.trim() || makeSlug(form.title),
        description: form.description.trim() || undefined,
        type: form.type,
        value: Number(form.value),
        currency: form.currency.trim().toUpperCase(),
        maxDiscountAmount: form.maxDiscountAmount
          ? Number(form.maxDiscountAmount)
          : undefined,
        minOrderAmount: Number(form.minOrderAmount || 0),
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        applicableProductIds: splitIds(form.applicableProductIds),
        applicableCategoryIds: splitIds(form.applicableCategoryIds),
        usageLimit: form.usageLimit
          ? Number(form.usageLimit)
          : undefined,
        perUserLimit: form.perUserLimit
          ? Number(form.perUserLimit)
          : undefined,
        isStackable: form.isStackable,
      };

      if (editingId) {
        await apiClient.patch(`/promotions/${editingId}`, payload);
        setSuccess("Promotion updated successfully.");
      } else {
        await apiClient.post("/promotions", payload);
        setSuccess("Promotion created successfully.");
      }

      setModalOpen(false);
      setForm(emptyForm);
      setEditingId(null);
      await loadPromotions();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(
    promotion: Promotion,
    status: "DRAFT" | "ACTIVE" | "PAUSED" | "ARCHIVED",
  ) {
    const confirmed = window.confirm(
      `Change "${promotion.title}" status to ${status}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiClient.patch(
        `/promotions/${promotion._id}/status`,
        { status },
      );

      setSuccess("Promotion status updated.");
      await loadPromotions();
    } catch (err) {
      setError(getError(err));
    }
  }

  async function deletePromotion(promotion: Promotion) {
    const confirmed = window.confirm(
      `Delete promotion "${promotion.title}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiClient.delete(`/promotions/${promotion._id}`);

      setSuccess("Promotion deleted successfully.");
      await loadPromotions();
    } catch (err) {
      setError(getError(err));
    }
  }

  const activeCount = promotions.filter(
    (item) => item.status === "ACTIVE",
  ).length;

  const draftCount = promotions.filter(
    (item) => item.status === "DRAFT",
  ).length;

  const archivedCount = promotions.filter(
    (item) => item.status === "ARCHIVED",
  ).length;

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Promotion Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create and manage promotional offers for customers.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Create Promotion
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

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Promotions" value={total} />
        <StatCard title="Active on Current Page" value={activeCount} />
        <StatCard title="Draft on Current Page" value={draftCount} />
        <StatCard title="Archived on Current Page" value={archivedCount} />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search title or slug..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {statuses.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <select
            value={typeFilter}
            onChange={(event) => {
              setTypeFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Promotion Types</option>
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED_AMOUNT">Fixed Amount</option>
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
          <h2 className="font-semibold text-slate-900">
            Promotions
          </h2>
          <span className="text-sm text-slate-500">
            {total} total records
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading promotions...
          </div>
        ) : promotions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No promotions found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Promotion</th>
                  <th className="px-4 py-3">Discount</th>
                  <th className="px-4 py-3">Minimum Order</th>
                  <th className="px-4 py-3">Period</th>
                  <th className="px-4 py-3">Usage</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {promotions.map((promotion) => (
                  <tr key={promotion._id} className="hover:bg-slate-50">
                    <td className="px-4 py-4">
                      <p className="font-semibold text-slate-900">
                        {promotion.title}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        /{promotion.slug}
                      </p>
                      <p className="mt-1 text-xs text-slate-400">
                        {promotion.isStackable
                          ? "Stackable"
                          : "Not stackable"}
                      </p>
                    </td>

                    <td className="px-4 py-4 font-medium text-slate-800">
                      {promotion.type === "PERCENTAGE"
                        ? `${promotion.value}%`
                        : `${promotion.currency} ${promotion.value}`}
                      {promotion.maxDiscountAmount !== undefined && (
                        <p className="mt-1 text-xs text-slate-500">
                          Max: {promotion.currency}{" "}
                          {promotion.maxDiscountAmount}
                        </p>
                      )}
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      {promotion.currency} {promotion.minOrderAmount}
                    </td>

                    <td className="px-4 py-4 text-xs text-slate-600">
                      <p>
                        Start:{" "}
                        {new Date(promotion.startsAt).toLocaleDateString()}
                      </p>
                      <p className="mt-1">
                        End:{" "}
                        {new Date(promotion.endsAt).toLocaleDateString()}
                      </p>
                    </td>

                    <td className="px-4 py-4 text-slate-700">
                      <p>{promotion.usageCount} used</p>
                      <p className="mt-1 text-xs text-slate-500">
                        Limit: {promotion.usageLimit ?? "Unlimited"}
                      </p>
                    </td>

                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyle(
                          promotion.status,
                        )}`}
                      >
                        {promotion.status}
                      </span>
                    </td>

                    <td className="px-4 py-4">
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(promotion)}
                          className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                        >
                          Edit
                        </button>

                        {promotion.status !== "ARCHIVED" && (
                          <>
                            {promotion.status === "ACTIVE" ? (
                              <button
                                type="button"
                                onClick={() =>
                                  void changeStatus(promotion, "PAUSED")
                                }
                                className="rounded-md bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-800"
                              >
                                Pause
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() =>
                                  void changeStatus(promotion, "ACTIVE")
                                }
                                className="rounded-md bg-green-100 px-2.5 py-1.5 text-xs font-medium text-green-800"
                              >
                                Activate
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(promotion, "ARCHIVED")
                              }
                              className="rounded-md bg-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                            >
                              Archive
                            </button>
                          </>
                        )}

                        {promotion.usageCount === 0 && (
                          <button
                            type="button"
                            onClick={() => void deletePromotion(promotion)}
                            className="rounded-md bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-col items-center justify-between gap-3 border-t border-slate-200 px-4 py-4 sm:flex-row">
          <p className="text-sm text-slate-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() =>
                setPage((current) => Math.min(totalPages, current + 1))
              }
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-6 w-full max-w-3xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Promotion" : "Create Promotion"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure the offer and its eligibility.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg px-3 py-1 text-xl text-slate-500 hover:bg-slate-100"
              >
                ×
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              {error && (
                <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Promotion Title" required>
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.title}
                    onChange={(event) => {
                      const title = event.target.value;
                      setForm((current) => ({
                        ...current,
                        title,
                        slug: editingId
                          ? current.slug
                          : makeSlug(title),
                      }));
                    }}
                    className="form-input"
                    placeholder="Summer Sale"
                  />
                </Field>

                <Field label="Promotion Slug" required>
                  <input
                    required
                    minLength={2}
                    maxLength={180}
                    pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
                    value={form.slug}
                    onChange={(event) =>
                      updateField("slug", event.target.value)
                    }
                    className="form-input"
                    placeholder="summer-sale"
                  />
                </Field>

                <Field label="Promotion Type" required>
                  <select
                    value={form.type}
                    onChange={(event) =>
                      updateField(
                        "type",
                        event.target.value as PromotionType,
                      )
                    }
                    className="form-input"
                  >
                    <option value="PERCENTAGE">Percentage</option>
                    <option value="FIXED_AMOUNT">Fixed Amount</option>
                  </select>
                </Field>

                <Field label="Discount Value" required>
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
                    className="form-input"
                    placeholder="10"
                  />
                </Field>

                <Field label="Currency" required>
                  <input
                    required
                    minLength={3}
                    maxLength={3}
                    value={form.currency}
                    onChange={(event) =>
                      updateField("currency", event.target.value)
                    }
                    className="form-input"
                    placeholder="BDT"
                  />
                </Field>

                <Field label="Maximum Discount Amount">
                  <input
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.maxDiscountAmount}
                    onChange={(event) =>
                      updateField("maxDiscountAmount", event.target.value)
                    }
                    className="form-input"
                    placeholder="Optional"
                  />
                </Field>

                <Field label="Minimum Order Amount">
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minOrderAmount}
                    onChange={(event) =>
                      updateField("minOrderAmount", event.target.value)
                    }
                    className="form-input"
                  />
                </Field>

                <Field label="Total Usage Limit">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.usageLimit}
                    onChange={(event) =>
                      updateField("usageLimit", event.target.value)
                    }
                    className="form-input"
                    placeholder="Unlimited"
                  />
                </Field>

                <Field label="Per User Limit">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={form.perUserLimit}
                    onChange={(event) =>
                      updateField("perUserLimit", event.target.value)
                    }
                    className="form-input"
                    placeholder="Unlimited"
                  />
                </Field>

                <Field label="Start Date & Time" required>
                  <input
                    required
                    type="datetime-local"
                    value={form.startsAt}
                    onChange={(event) =>
                      updateField("startsAt", event.target.value)
                    }
                    className="form-input"
                  />
                </Field>

                <Field label="End Date & Time" required>
                  <input
                    required
                    type="datetime-local"
                    min={form.startsAt || undefined}
                    value={form.endsAt}
                    onChange={(event) =>
                      updateField("endsAt", event.target.value)
                    }
                    className="form-input"
                  />
                </Field>
              </div>

              <Field label="Description">
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  className="form-input"
                  placeholder="Describe this promotion..."
                />
              </Field>

              <Field label="Applicable Product IDs">
                <textarea
                  rows={2}
                  value={form.applicableProductIds}
                  onChange={(event) =>
                    updateField("applicableProductIds", event.target.value)
                  }
                  className="form-input"
                  placeholder="MongoDB ObjectIds separated by commas. Leave empty for all products."
                />
              </Field>

              <Field label="Applicable Category IDs">
                <textarea
                  rows={2}
                  value={form.applicableCategoryIds}
                  onChange={(event) =>
                    updateField("applicableCategoryIds", event.target.value)
                  }
                  className="form-input"
                  placeholder="MongoDB ObjectIds separated by commas. Leave empty for all categories."
                />
              </Field>

              <label className="flex items-center gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={form.isStackable}
                  onChange={(event) =>
                    updateField("isStackable", event.target.checked)
                  }
                  className="h-4 w-4"
                />
                <span>
                  <span className="block text-sm font-semibold text-slate-800">
                    Allow Stackable Promotion
                  </span>
                  <span className="text-xs text-slate-500">
                    Allow this promotion to be combined with other offers.
                  </span>
                </span>
              </label>

              <div className="flex justify-end gap-3 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-medium"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Update Promotion"
                      : "Create Promotion"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <style jsx>{`
        .form-input {
          width: 100%;
          border: 1px solid #cbd5e1;
          border-radius: 8px;
          padding: 10px 12px;
          font-size: 14px;
          color: #0f172a;
          outline: none;
          background: white;
        }

        .form-input:focus {
          border-color: #2563eb;
          box-shadow: 0 0 0 2px rgb(37 99 235 / 10%);
        }
      `}</style>
    </div>
  );
}

function Field({
  label,
  required,
  children,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-medium text-slate-700">
        {label}
        {required && <span className="ml-1 text-red-500">*</span>}
      </span>
      {children}
    </label>
  );
}

function StatCard({
  title,
  value,
}: {
  title: string;
  value: number;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <p className="text-sm text-slate-500">{title}</p>
      <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
    </div>
  );
}
