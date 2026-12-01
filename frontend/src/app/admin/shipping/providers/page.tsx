"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import apiClient from "@/services/api/client";

type ProviderStatus = "active" | "inactive";

type Provider = {
  _id: string;
  code: string;
  name: string;
  description?: string;
  website?: string;
  trackingUrlTemplate?: string;
  supportsTracking: boolean;
  status: ProviderStatus;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
};

type ProviderForm = {
  code: string;
  name: string;
  description: string;
  website: string;
  trackingUrlTemplate: string;
  supportsTracking: boolean;
  status: ProviderStatus;
  notes: string;
};

const emptyForm: ProviderForm = {
  code: "",
  name: "",
  description: "",
  website: "",
  trackingUrlTemplate: "",
  supportsTracking: false,
  status: "active",
  notes: "",
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm text-gray-900 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

function errorMessage(error: unknown): string {
  const value = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    value?.response?.data?.message ||
    value?.message ||
    "Something went wrong. Please try again."
  );
}

export default function ShippingProvidersPage() {
  const [items, setItems] = useState<Provider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Provider | null>(null);
  const [form, setForm] = useState<ProviderForm>(emptyForm);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get("/shipping/providers", {
        params: {
          page,
          limit: 20,
          search: search.trim() || undefined,
          status: statusFilter || undefined,
          sort: "name",
        },
      });

      const payload = response.data;
      setItems(Array.isArray(payload.data) ? payload.data : []);
      setTotal(Number(payload.pagination?.total ?? 0));
      setTotalPages(Number(payload.pagination?.totalPages ?? 0));
    } catch (err) {
      setError(errorMessage(err));
      setItems([]);
      setTotal(0);
      setTotalPages(0);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const openCreate = () => {
    setEditing(null);
    setForm({ ...emptyForm });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const openEdit = (provider: Provider) => {
    setEditing(provider);
    setForm({
      code: provider.code,
      name: provider.name,
      description: provider.description ?? "",
      website: provider.website ?? "",
      trackingUrlTemplate: provider.trackingUrlTemplate ?? "",
      supportsTracking: provider.supportsTracking,
      status: provider.status,
      notes: provider.notes ?? "",
    });
    setError("");
    setSuccess("");
    setModalOpen(true);
  };

  const updateField = <K extends keyof ProviderForm>(
    key: K,
    value: ProviderForm[K],
  ) => {
    setForm((previous) => ({ ...previous, [key]: value }));
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const payload = {
      ...form,
      code: form.code.trim().toLowerCase(),
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      website: form.website.trim() || undefined,
      trackingUrlTemplate: form.trackingUrlTemplate.trim() || undefined,
      notes: form.notes.trim() || undefined,
    };

    try {
      if (editing) {
        await apiClient.patch(
          `/shipping/providers/${editing._id}`,
          payload,
        );
        setSuccess("Shipping provider updated successfully.");
      } else {
        await apiClient.post("/shipping/providers", payload);
        setSuccess("Shipping provider created successfully.");
      }

      setModalOpen(false);
      setEditing(null);
      setForm({ ...emptyForm });
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const deleteProvider = async (provider: Provider) => {
    if (
      !window.confirm(
        `Delete "${provider.name}"? Existing shipment records will not be changed.`,
      )
    ) {
      return;
    }

    setDeletingId(provider._id);
    setError("");
    setSuccess("");

    try {
      await apiClient.delete(`/shipping/providers/${provider._id}`);
      setSuccess("Shipping provider deleted successfully.");
      await load();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDeletingId("");
    }
  };

  const toggleStatus = async (provider: Provider) => {
    setError("");
    setSuccess("");

    try {
      const nextStatus: ProviderStatus =
        provider.status === "active" ? "inactive" : "active";

      await apiClient.patch(`/shipping/providers/${provider._id}`, {
        status: nextStatus,
      });

      setSuccess(
        `Provider ${nextStatus === "active" ? "activated" : "deactivated"}.`,
      );
      await load();
    } catch (err) {
      setError(errorMessage(err));
    }
  };

  return (
    <div className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Truck className="h-6 w-6 text-blue-600" />
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Shipping Providers
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Manage shipping carrier profiles and tracking configuration.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium dark:border-gray-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Add Provider
          </button>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="flex items-center gap-2 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800 dark:border-green-900 dark:bg-green-950/30 dark:text-green-300">
          <CheckCircle2 className="h-4 w-4" />
          {success}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Total Providers</p>
          <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">
            {total}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Active on This Page</p>
          <p className="mt-1 text-2xl font-bold text-green-600">
            {items.filter((item) => item.status === "active").length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
          <p className="text-sm text-gray-500">Tracking Supported</p>
          <p className="mt-1 text-2xl font-bold text-blue-600">
            {items.filter((item) => item.supportsTracking).length}
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search provider name or code..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <select
          value={statusFilter}
          onChange={(event) => {
            setStatusFilter(event.target.value);
            setPage(1);
          }}
          className={`${inputClass} sm:w-48`}
        >
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <tr>
                <th className="px-4 py-3">Provider</th>
                <th className="px-4 py-3">Code</th>
                <th className="px-4 py-3">Tracking</th>
                <th className="px-4 py-3">Website</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center">
                    <Loader2 className="mx-auto h-6 w-6 animate-spin text-blue-600" />
                    <p className="mt-2 text-gray-500">Loading providers...</p>
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-12 text-center text-gray-500">
                    No shipping providers found.
                  </td>
                </tr>
              ) : (
                items.map((provider) => (
                  <tr key={provider._id}>
                    <td className="px-4 py-4">
                      <p className="font-semibold text-gray-900 dark:text-white">
                        {provider.name}
                      </p>
                      <p className="mt-1 max-w-xs truncate text-xs text-gray-500">
                        {provider.description || "No description"}
                      </p>
                    </td>
                    <td className="px-4 py-4 font-mono text-xs">
                      {provider.code}
                    </td>
                    <td className="px-4 py-4">
                      {provider.supportsTracking ? "Supported" : "Not configured"}
                    </td>
                    <td className="px-4 py-4">
                      {provider.website ? (
                        <a
                          href={provider.website}
                          target="_blank"
                          rel="noreferrer"
                          className="text-blue-600 hover:underline"
                        >
                          Open website
                        </a>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                          provider.status === "active"
                            ? "bg-green-100 text-green-700 dark:bg-green-950 dark:text-green-300"
                            : "bg-gray-100 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        {provider.status}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void toggleStatus(provider)}
                          className="rounded-lg border border-gray-200 px-2.5 py-2 text-xs dark:border-gray-700"
                        >
                          {provider.status === "active" ? "Deactivate" : "Activate"}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(provider)}
                          aria-label="Edit provider"
                          className="rounded-lg border border-gray-200 p-2 dark:border-gray-700"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteProvider(provider)}
                          disabled={deletingId === provider._id}
                          aria-label="Delete provider"
                          className="rounded-lg border border-red-200 p-2 text-red-600 disabled:opacity-50 dark:border-red-900"
                        >
                          {deletingId === provider._id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col justify-between gap-3 border-t border-gray-200 px-4 py-3 text-sm dark:border-gray-800 sm:flex-row sm:items-center">
          <span className="text-gray-500">
            {total} provider(s) · Page {page} of {Math.max(totalPages, 1)}
          </span>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-lg border border-gray-300 px-3 py-2 disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading || totalPages === 0}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-lg border border-gray-300 px-3 py-2 disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <div className="my-6 w-full max-w-2xl rounded-2xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 p-5 dark:border-gray-800">
              <div>
                <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                  {editing ? "Edit Shipping Provider" : "Add Shipping Provider"}
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Configure provider details. This does not activate a carrier API integration.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={submit} className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium">
                  Provider Name *
                  <input
                    required
                    minLength={2}
                    maxLength={120}
                    value={form.name}
                    onChange={(event) => updateField("name", event.target.value)}
                    className={inputClass}
                    placeholder="Example: Aramex"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Provider Code *
                  <input
                    required
                    minLength={2}
                    maxLength={50}
                    pattern="[A-Za-z0-9_-]+"
                    value={form.code}
                    onChange={(event) => updateField("code", event.target.value)}
                    className={inputClass}
                    placeholder="Example: aramex"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  Description
                  <textarea
                    rows={2}
                    maxLength={500}
                    value={form.description}
                    onChange={(event) => updateField("description", event.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Website
                  <input
                    type="url"
                    value={form.website}
                    onChange={(event) => updateField("website", event.target.value)}
                    className={inputClass}
                    placeholder="https://example.com"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium">
                  Status
                  <select
                    value={form.status}
                    onChange={(event) =>
                      updateField("status", event.target.value as ProviderStatus)
                    }
                    className={inputClass}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  Tracking URL Template
                  <input
                    value={form.trackingUrlTemplate}
                    onChange={(event) => updateField("trackingUrlTemplate", event.target.value)}
                    className={inputClass}
                    placeholder="https://carrier.example/track/{trackingNumber}"
                  />
                  <span className="block text-xs font-normal text-gray-500">
                    Use {"{trackingNumber}"} as the tracking number placeholder.
                  </span>
                </label>
                <label className="flex items-center gap-2 text-sm sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={form.supportsTracking}
                    onChange={(event) => updateField("supportsTracking", event.target.checked)}
                    className="h-4 w-4 rounded"
                  />
                  Tracking URL is configured for this provider
                </label>
                <label className="space-y-1.5 text-sm font-medium sm:col-span-2">
                  Internal Notes
                  <textarea
                    rows={3}
                    maxLength={1000}
                    value={form.notes}
                    onChange={(event) => updateField("notes", event.target.value)}
                    className={inputClass}
                  />
                </label>
              </div>

              {error && (
                <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700 dark:bg-red-950/30 dark:text-red-300">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2 border-t border-gray-200 pt-4 dark:border-gray-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm dark:border-gray-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editing ? "Save Changes" : "Create Provider"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
