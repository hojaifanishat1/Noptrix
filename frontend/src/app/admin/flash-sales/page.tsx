"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";

type Status = "DRAFT" | "ACTIVE" | "INACTIVE";

type SaleProduct = {
  productId: string;
  salePrice: string;
  quantityLimit: string;
};

type FlashSaleProduct = {
  productId: string;
  salePrice: number;
  quantityLimit?: number | null;
  soldQuantity: number;
};

type FlashSale = {
  _id: string;
  name: string;
  description?: string;
  startsAt: string;
  endsAt: string;
  products: FlashSaleProduct[];
  status: Status;
  priority: number;
  createdAt: string;
};

type ListResponse = {
  success: boolean;
  data: FlashSale[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};

type FormState = {
  name: string;
  description: string;
  startsAt: string;
  endsAt: string;
  status: Status;
  priority: string;
  products: SaleProduct[];
};

const emptyProduct: SaleProduct = {
  productId: "",
  salePrice: "",
  quantityLimit: "",
};

const emptyForm: FormState = {
  name: "",
  description: "",
  startsAt: "",
  endsAt: "",
  status: "DRAFT",
  priority: "0",
  products: [{ ...emptyProduct }],
};

const statusOptions: Status[] = ["DRAFT", "ACTIVE", "INACTIVE"];

function getError(error: unknown): string {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as {
      response?: { data?: { message?: string } };
    }).response;

    return response?.data?.message || "Request failed.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

function toDateInput(value: string): string {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  const local = new Date(
    date.getTime() - date.getTimezoneOffset() * 60000,
  );

  return local.toISOString().slice(0, 16);
}

function statusClass(status: Status): string {
  switch (status) {
    case "ACTIVE":
      return "bg-green-100 text-green-700";
    case "INACTIVE":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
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
      <span className="text-sm font-medium text-slate-700">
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

export default function FlashSalesPage() {
  const [sales, setSales] = useState<FlashSale[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm);

  const loadSales = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await apiClient.get<ListResponse>("/flash-sales", {
        params: {
          page,
          limit: 20,
          search: search || undefined,
          status: statusFilter || undefined,
        },
      });

      setSales(response.data.data || []);
      setTotal(response.data.pagination?.total || 0);
      setTotalPages(response.data.pagination?.totalPages || 1);
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadSales();
  }, [loadSales]);

  function updateField<K extends keyof FormState>(
    key: K,
    value: FormState[K],
  ) {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
  }

  function updateProduct(
    index: number,
    key: keyof SaleProduct,
    value: string,
  ) {
    setForm((current) => ({
      ...current,
      products: current.products.map((product, i) =>
        i === index ? { ...product, [key]: value } : product,
      ),
    }));
  }

  function addProduct() {
    setForm((current) => ({
      ...current,
      products: [...current.products, { ...emptyProduct }],
    }));
  }

  function removeProduct(index: number) {
    setForm((current) => ({
      ...current,
      products: current.products.filter((_, i) => i !== index),
    }));
  }

  function openCreate() {
    setEditingId(null);
    setForm({
      ...emptyForm,
      products: [{ ...emptyProduct }],
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  }

  function openEdit(sale: FlashSale) {
    setEditingId(sale._id);

    setForm({
      name: sale.name,
      description: sale.description || "",
      startsAt: toDateInput(sale.startsAt),
      endsAt: toDateInput(sale.endsAt),
      status: sale.status,
      priority: String(sale.priority ?? 0),
      products: sale.products.map((product) => ({
        productId: String(product.productId),
        salePrice: String(product.salePrice),
        quantityLimit:
          product.quantityLimit != null
            ? String(product.quantityLimit)
            : "",
      })),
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

      const products = form.products.map((product) => ({
        productId: product.productId.trim(),
        salePrice: Number(product.salePrice),
        quantityLimit: product.quantityLimit
          ? Number(product.quantityLimit)
          : null,
      }));

      const payload = {
        name: form.name.trim(),
        description: form.description.trim() || undefined,
        startsAt: new Date(form.startsAt).toISOString(),
        endsAt: new Date(form.endsAt).toISOString(),
        status: form.status,
        priority: Number(form.priority || 0),
        products,
      };

      if (editingId) {
        await apiClient.patch(`/flash-sales/${editingId}`, payload);
        setSuccess("Flash sale updated successfully.");
      } else {
        await apiClient.post("/flash-sales", payload);
        setSuccess("Flash sale created successfully.");
      }

      setModalOpen(false);
      setEditingId(null);
      setForm(emptyForm);

      await loadSales();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(sale: FlashSale, status: Status) {
    const confirmed = window.confirm(
      `Change "${sale.name}" status to ${status}?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiClient.patch(`/flash-sales/${sale._id}`, { status });

      setSuccess("Flash sale status updated.");
      await loadSales();
    } catch (err) {
      setError(getError(err));
    }
  }

  async function deleteSale(sale: FlashSale) {
    const confirmed = window.confirm(
      `Delete flash sale "${sale.name}"?`,
    );

    if (!confirmed) return;

    try {
      setError("");
      setSuccess("");

      await apiClient.delete(`/flash-sales/${sale._id}`);

      setSuccess("Flash sale deleted successfully.");
      await loadSales();
    } catch (err) {
      setError(getError(err));
    }
  }

  const activeCount = sales.filter(
    (sale) => sale.status === "ACTIVE",
  ).length;

  const draftCount = sales.filter(
    (sale) => sale.status === "DRAFT",
  ).length;

  const inactiveCount = sales.filter(
    (sale) => sale.status === "INACTIVE",
  ).length;

  const activeProducts = sales.reduce(
    (sum, sale) => sum + sale.products.length,
    0,
  );

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Flash Sales Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage time-limited product offers and sale inventory.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
        >
          + Create Flash Sale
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
        <StatCard title="Total Flash Sales" value={total} />
        <StatCard title="Active on Current Page" value={activeCount} />
        <StatCard title="Draft on Current Page" value={draftCount} />
        <StatCard title="Products on Current Page" value={activeProducts} />
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search flash sale name..."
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
            {statusOptions.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-4">
          <h2 className="font-semibold text-slate-900">Flash Sales</h2>
          <span className="text-sm text-slate-500">
            {total} total records
          </span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Loading flash sales...
          </div>
        ) : sales.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            No flash sales found.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Flash Sale</th>
                  <th className="px-4 py-3">Duration</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Units Sold</th>
                  <th className="px-4 py-3">Priority</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-100">
                {sales.map((sale) => {
                  const sold = sale.products.reduce(
                    (sum, product) => sum + (product.soldQuantity || 0),
                    0,
                  );

                  const now = Date.now();
                  const started = new Date(sale.startsAt).getTime() <= now;
                  const ended = new Date(sale.endsAt).getTime() <= now;

                  let durationLabel = "Scheduled";

                  if (ended) durationLabel = "Ended";
                  else if (started) durationLabel = "Running";

                  return (
                    <tr key={sale._id} className="hover:bg-slate-50">
                      <td className="px-4 py-4">
                        <p className="font-semibold text-slate-900">
                          {sale.name}
                        </p>
                        <p className="mt-1 max-w-xs truncate text-xs text-slate-500">
                          {sale.description || "No description"}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-xs text-slate-600">
                        <p>
                          {new Date(sale.startsAt).toLocaleString()}
                        </p>
                        <p className="mt-1">
                          {new Date(sale.endsAt).toLocaleString()}
                        </p>
                        <p className="mt-1 font-semibold">
                          {durationLabel}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        {sale.products.length}
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        {sold}
                      </td>

                      <td className="px-4 py-4 text-slate-700">
                        {sale.priority}
                      </td>

                      <td className="px-4 py-4">
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(
                            sale.status,
                          )}`}
                        >
                          {sale.status}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(sale)}
                            className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                          >
                            Edit
                          </button>

                          {sale.status === "ACTIVE" ? (
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(sale, "INACTIVE")
                              }
                              className="rounded-md bg-amber-100 px-2.5 py-1.5 text-xs font-medium text-amber-800"
                            >
                              Deactivate
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                void changeStatus(sale, "ACTIVE")
                              }
                              className="rounded-md bg-green-100 px-2.5 py-1.5 text-xs font-medium text-green-800"
                            >
                              Activate
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void deleteSale(sale)}
                            className="rounded-md bg-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700"
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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
          <div className="my-6 w-full max-w-4xl rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <div>
                <h2 className="text-lg font-bold text-slate-900">
                  {editingId ? "Edit Flash Sale" : "Create Flash Sale"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure sale timing, products and inventory limits.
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
                <Field label="Flash Sale Name" required>
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    className="form-input"
                    placeholder="Weekend Mega Sale"
                  />
                </Field>

                <Field label="Priority">
                  <input
                    type="number"
                    step="1"
                    value={form.priority}
                    onChange={(event) =>
                      updateField("priority", event.target.value)
                    }
                    className="form-input"
                    placeholder="0"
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

                <Field label="Status">
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField("status", event.target.value as Status)
                    }
                    className="form-input"
                  >
                    {statusOptions.map((status) => (
                      <option key={status} value={status}>
                        {status}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <Field label="Description">
                <textarea
                  rows={3}
                  maxLength={1000}
                  value={form.description}
                  onChange={(event) =>
                    updateField("description", event.target.value)
                  }
                  className="form-input"
                  placeholder="Describe this flash sale..."
                />
              </Field>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      Sale Products
                    </h3>
                    <p className="text-xs text-slate-500">
                      Enter each product MongoDB ID and its sale price.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addProduct}
                    className="rounded-lg border border-blue-300 px-3 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    + Add Product
                  </button>
                </div>

                {form.products.map((product, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-12"
                  >
                    <div className="md:col-span-5">
                      <Field label={`Product ID #${index + 1}`} required>
                        <input
                          required
                          value={product.productId}
                          onChange={(event) =>
                            updateProduct(
                              index,
                              "productId",
                              event.target.value,
                            )
                          }
                          className="form-input"
                          placeholder="24-character MongoDB ObjectId"
                        />
                      </Field>
                    </div>

                    <div className="md:col-span-3">
                      <Field label="Sale Price" required>
                        <input
                          required
                          type="number"
                          min="0"
                          step="0.01"
                          value={product.salePrice}
                          onChange={(event) =>
                            updateProduct(
                              index,
                              "salePrice",
                              event.target.value,
                            )
                          }
                          className="form-input"
                          placeholder="0.00"
                        />
                      </Field>
                    </div>

                    <div className="md:col-span-3">
                      <Field label="Quantity Limit">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          value={product.quantityLimit}
                          onChange={(event) =>
                            updateProduct(
                              index,
                              "quantityLimit",
                              event.target.value,
                            )
                          }
                          className="form-input"
                          placeholder="Unlimited"
                        />
                      </Field>
                    </div>

                    <div className="flex items-end md:col-span-1">
                      <button
                        type="button"
                        disabled={form.products.length <= 1}
                        onClick={() => removeProduct(index)}
                        className="w-full rounded-lg bg-red-100 px-3 py-2 text-sm font-semibold text-red-700 disabled:opacity-40"
                      >
                        ×
                      </button>
                    </div>
                  </div>
                ))}
              </div>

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
                      ? "Update Flash Sale"
                      : "Create Flash Sale"}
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
