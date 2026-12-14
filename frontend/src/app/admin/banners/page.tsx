"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";
import ImageUploader from "@/components/common/ImageUploader";

type BannerStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

type Banner = {
  _id: string;
  title: string;
  imageUrl: string;
  mobileImageUrl?: string;
  altText?: string;
  targetUrl?: string;
  placement: string;
  status: BannerStatus;
  sortOrder: number;
  startsAt?: string;
  endsAt?: string;
  createdAt?: string;
  updatedAt?: string;
};

type BannerForm = {
  title: string;
  imageUrl: string;
  mobileImageUrl: string;
  altText: string;
  targetUrl: string;
  placement: string;
  status: BannerStatus;
  sortOrder: number;
  startsAt: string;
  endsAt: string;
};

const EMPTY_FORM: BannerForm = {
  title: "",
  imageUrl: "",
  mobileImageUrl: "",
  altText: "",
  targetUrl: "",
  placement: "homepage",
  status: "DRAFT",
  sortOrder: 0,
  startsAt: "",
  endsAt: "",
};

const STATUSES: BannerStatus[] = [
  "DRAFT",
  "SCHEDULED",
  "ACTIVE",
  "INACTIVE",
  "ARCHIVED",
];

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
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60000)
    .toISOString()
    .slice(0, 16);
}

function statusClass(status: BannerStatus) {
  const styles: Record<BannerStatus, string> = {
    DRAFT: "bg-slate-100 text-slate-700",
    SCHEDULED: "bg-blue-100 text-blue-700",
    ACTIVE: "bg-emerald-100 text-emerald-700",
    INACTIVE: "bg-amber-100 text-amber-800",
    ARCHIVED: "bg-purple-100 text-purple-700",
  };
  return styles[status];
}

export default function AdminBannersPage() {
  const [banners, setBanners] = useState<Banner[]>([]);
  const [form, setForm] = useState<BannerForm>(EMPTY_FORM);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [placementFilter, setPlacementFilter] = useState("ALL");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadBanners = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiClient.get("/marketing/banners");
      const payload = response.data?.data;
      setBanners(Array.isArray(payload) ? payload : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBanners();
  }, [loadBanners]);

  const placements = useMemo(
    () => [...new Set(banners.map((banner) => banner.placement))],
    [banners],
  );

  const filteredBanners = useMemo(() => {
    const term = search.trim().toLowerCase();

    return banners.filter((banner) => {
      const matchesSearch =
        !term ||
        banner.title.toLowerCase().includes(term) ||
        banner.placement.toLowerCase().includes(term) ||
        (banner.altText || "").toLowerCase().includes(term);

      const matchesStatus =
        statusFilter === "ALL" || banner.status === statusFilter;

      const matchesPlacement =
        placementFilter === "ALL" ||
        banner.placement === placementFilter;

      return matchesSearch && matchesStatus && matchesPlacement;
    });
  }, [banners, search, statusFilter, placementFilter]);

  const counts = useMemo(
    () => ({
      total: banners.length,
      active: banners.filter((b) => b.status === "ACTIVE").length,
      scheduled: banners.filter((b) => b.status === "SCHEDULED").length,
      draft: banners.filter((b) => b.status === "DRAFT").length,
    }),
    [banners],
  );

  function updateField<K extends keyof BannerForm>(
    key: K,
    value: BannerForm[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function openCreateForm() {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setNotice("");
    setShowForm(true);
  }

  function openEditForm(banner: Banner) {
    setEditingId(banner._id);
    setForm({
      title: banner.title,
      imageUrl: banner.imageUrl,
      mobileImageUrl: banner.mobileImageUrl || "",
      altText: banner.altText || "",
      targetUrl: banner.targetUrl || "",
      placement: banner.placement,
      status: banner.status,
      sortOrder: banner.sortOrder ?? 0,
      startsAt: toLocalDate(banner.startsAt),
      endsAt: toLocalDate(banner.endsAt),
    });
    setError("");
    setNotice("");
    setShowForm(true);
  }


  async function uploadBannerImage(
    file: File,
    field: "imageUrl" | "mobileImageUrl",
  ) {
    const body = new FormData();
    body.append("image", file);

    setUploadingImage(true);
    setError("");
    setNotice("");

    try {
      const response = await apiClient.post<{
        success: boolean;
        data?: { imageUrl?: string; publicId?: string };
      }>("/marketing/banners/upload", body);

      const imageUrl = response.data?.data?.imageUrl;
      if (!imageUrl) {
        throw new Error("Upload succeeded but image URL was not returned.");
      }

      updateField(field, imageUrl);
      setNotice(
        field === "imageUrl"
          ? "Desktop banner image uploaded."
          : "Mobile banner image uploaded."
      );
    } catch (error) {
      setError(getErrorMessage(error));
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    if (
      form.startsAt &&
      form.endsAt &&
      new Date(form.endsAt) <= new Date(form.startsAt)
    ) {
      setError("End date must be later than start date.");
      setSaving(false);
      return;
    }

    const payload = {
      title: form.title.trim(),
      imageUrl: form.imageUrl.trim(),
      ...(form.mobileImageUrl.trim()
        ? { mobileImageUrl: form.mobileImageUrl.trim() }
        : {}),
      ...(form.altText.trim() ? { altText: form.altText.trim() } : {}),
      ...(form.targetUrl.trim() ? { targetUrl: form.targetUrl.trim() } : {}),
      placement: form.placement.trim().toLowerCase(),
      status: form.status,
      sortOrder: Number(form.sortOrder),
      ...(form.startsAt
        ? { startsAt: new Date(form.startsAt).toISOString() }
        : {}),
      ...(form.endsAt
        ? { endsAt: new Date(form.endsAt).toISOString() }
        : {}),
    };

    try {
      if (editingId) {
        await apiClient.patch(`/marketing/banners/${editingId}`, payload);
        setNotice("Banner updated successfully.");
      } else {
        await apiClient.post("/marketing/banners", payload);
        setNotice("Banner created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      await loadBanners();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(banner: Banner) {
    const confirmed = window.confirm(
      `Delete "${banner.title}"? This action cannot be undone.`,
    );
    if (!confirmed) return;

    setDeletingId(banner._id);
    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/marketing/banners/${banner._id}`);
      setNotice("Banner deleted successfully.");
      await loadBanners();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  }

  async function changeStatus(banner: Banner, status: BannerStatus) {
    setError("");
    setNotice("");

    try {
      await apiClient.patch(`/marketing/banners/${banner._id}`, { status });
      setNotice("Banner status updated.");
      await loadBanners();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-medium text-indigo-600">
            MARKETING MANAGEMENT
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            Banner Management
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, schedule and manage promotional banners.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => void loadBanners()}
            disabled={loading}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            Refresh
          </button>
          <button
            onClick={openCreateForm}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            + Create Banner
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      {notice && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">
          {notice}
        </div>
      )}

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[
          ["Total Banners", counts.total],
          ["Active", counts.active],
          ["Scheduled", counts.scheduled],
          ["Draft", counts.draft],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="mt-2 text-2xl font-bold text-slate-900">{value}</p>
          </div>
        ))}
      </section>

      {showForm && (
        <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-bold text-slate-900">
              {editingId ? "Edit Banner" : "Create Banner"}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                Banner Title *
                <input
                  required
                  minLength={2}
                  maxLength={150}
                  value={form.title}
                  onChange={(e) => updateField("title", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Summer Sale"
                />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Banner Position *
                <select
                  required
                  value={[
                    "homepage",
                    "home_top",
                    "home_after_categories",
                    "home_middle",
                    "home_bottom",
                    "custom",
                  ].includes(form.placement)
                    ? form.placement
                    : "custom"}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value !== "custom") {
                      updateField("placement", value);
                    } else {
                      updateField("placement", "");
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  <option value="homepage">Website Homepage (Legacy)</option>
                  <option value="home_top">Mobile Home - Top</option>
                  <option value="home_after_categories">Mobile Home - After Categories</option>
                  <option value="home_middle">Mobile Home - Middle</option>
                  <option value="home_bottom">Mobile Home - Bottom</option>
                  <option value="custom">Custom Position</option>
                </select>

                {(form.placement === "" ||
                  ![
                    "homepage",
                    "home_top",
                    "home_after_categories",
                    "home_middle",
                    "home_bottom",
                  ].includes(form.placement)) && (
                  <input
                    required
                    maxLength={80}
                    value={form.placement}
                    onChange={(e) =>
                      updateField(
                        "placement",
                        e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, "_")
                      )
                    }
                    className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2"
                    placeholder="Example: home_section_5"
                  />
                )}

                <p className="text-xs text-slate-500">
                  Select a position or enter a custom placement key.
                </p>
              </label>

              <div className="md:col-span-2">
                <ImageUploader
                  label="Desktop Banner Image *"
                  description="Select an image to upload it to Cloudinary (max 10 MB)."
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  maxSizeMB={10}
                  disabled={uploadingImage || saving}
                  previewUrl={form.imageUrl || null}
                  onChange={(file) => {
                    if (file) void uploadBannerImage(file, "imageUrl");
                  }}
                  onRemove={() => updateField("imageUrl", "")}
                />
                {!form.imageUrl && (
                  <p className="mt-1 text-xs text-rose-600">
                    Desktop banner image is required.
                  </p>
                )}
              </div>

              <div>
                <ImageUploader
                  label="Mobile Banner Image (Optional)"
                  description="Optional mobile-specific image. Uploads to Cloudinary."
                  accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
                  maxSizeMB={10}
                  disabled={uploadingImage || saving}
                  previewUrl={form.mobileImageUrl || null}
                  onChange={(file) => {
                    if (file) void uploadBannerImage(file, "mobileImageUrl");
                  }}
                  onRemove={() => updateField("mobileImageUrl", "")}
                />
              </div>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Target URL
                <input
                  type="url"
                  value={form.targetUrl}
                  onChange={(e) => updateField("targetUrl", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="https://example.com/sale"
                />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Alt Text
                <input
                  maxLength={250}
                  value={form.altText}
                  onChange={(e) => updateField("altText", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  placeholder="Describe the banner image"
                />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Status
                <select
                  value={form.status}
                  onChange={(e) => updateField("status", e.target.value as BannerStatus)}
                  className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>{status}</option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Sort Order
                <input
                  type="number"
                  min={0}
                  max={100000}
                  value={form.sortOrder}
                  onChange={(e) => updateField("sortOrder", Number(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Starts At
                <input
                  type="datetime-local"
                  value={form.startsAt}
                  onChange={(e) => updateField("startsAt", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>

              <label className="space-y-1 text-sm font-medium text-slate-700">
                Ends At
                <input
                  type="datetime-local"
                  value={form.endsAt}
                  onChange={(e) => updateField("endsAt", e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2"
                />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-4">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {saving ? "Saving..." : editingId ? "Save Changes" : "Create Banner"}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="grid gap-3 border-b border-slate-200 p-4 md:grid-cols-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search banners..."
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Statuses</option>
            {STATUSES.map((status) => (
              <option key={status} value={status}>{status}</option>
            ))}
          </select>
          <select
            value={placementFilter}
            onChange={(e) => setPlacementFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All Placements</option>
            {placements.map((placement) => (
              <option key={placement} value={placement}>{placement}</option>
            ))}
          </select>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Loading banners...</div>
        ) : filteredBanners.length === 0 ? (
          <div className="p-10 text-center">
            <p className="font-semibold text-slate-700">No banners found</p>
            <p className="mt-1 text-sm text-slate-500">Create a banner or change your filters.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              columns={[
                {
                  key: "banner",
                  header: "Banner",
                  className: "px-4 py-3",
                  headerClassName: "px-4 py-3",
                  cell: (banner) => {
                    return (
                      <>
                        <div className="flex items-center gap-3">
                          <img
                            src={banner.imageUrl}
                            alt={banner.altText || banner.title}
                            className="h-14 w-24 rounded-md border border-slate-200 object-cover"
                          />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {banner.title}
                            </p>
                            <p className="mt-1 max-w-48 truncate text-xs text-slate-500">
                              {banner.targetUrl || "No target URL"}
                            </p>
                          </div>
                        </div>
                      </>
                    );
                  },
                },
                {
                  key: "placement",
                  header: "Placement",
                  className: "px-4 py-3 text-slate-600",
                  headerClassName: "px-4 py-3",
                  cell: (banner) => {
                    return <>{banner.placement}</>;
                  },
                },
                {
                  key: "status",
                  header: "Status",
                  className: "px-4 py-3",
                  headerClassName: "px-4 py-3",
                  cell: (banner) => {
                    return (
                      <>
                        <select
                          aria-label={`Status for ${banner.title}`}
                          value={banner.status}
                          onChange={(e) =>
                            void changeStatus(
                              banner,
                              e.target.value as BannerStatus,
                            )
                          }
                          className={`rounded-full border-0 px-3 py-1 text-xs font-semibold ${statusClass(banner.status)}`}
                        >
                          {STATUSES.map((status) => (
                            <option key={status} value={status}>
                              {status}
                            </option>
                          ))}
                        </select>
                      </>
                    );
                  },
                },
                {
                  key: "sort-order",
                  header: "Sort Order",
                  className: "px-4 py-3 text-slate-600",
                  headerClassName: "px-4 py-3",
                  cell: (banner) => {
                    return <>{banner.sortOrder}</>;
                  },
                },
                {
                  key: "schedule",
                  header: "Schedule",
                  className: "px-4 py-3 text-xs text-slate-500",
                  headerClassName: "px-4 py-3",
                  cell: (banner) => {
                    return (
                      <>
                        <div>
                          Start:{" "}
                          {banner.startsAt
                            ? new Date(banner.startsAt).toLocaleString()
                            : "Not set"}
                        </div>
                        <div className="mt-1">
                          End:{" "}
                          {banner.endsAt
                            ? new Date(banner.endsAt).toLocaleString()
                            : "Not set"}
                        </div>
                      </>
                    );
                  },
                },
                {
                  key: "actions",
                  header: "Actions",
                  className: "px-4 py-3",
                  headerClassName: "px-4 py-3 text-right",
                  cell: (banner) => {
                    return (
                      <>
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openEditForm(banner)}
                            className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => void handleDelete(banner)}
                            disabled={deletingId === banner._id}
                            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                          >
                            {deletingId === banner._id
                              ? "Deleting..."
                              : "Delete"}
                          </button>
                        </div>
                      </>
                    );
                  },
                },
              ]}
              data={filteredBanners}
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
        )}

        <div className="border-t border-slate-200 px-4 py-3 text-xs text-slate-500">
          Showing {filteredBanners.length} of {banners.length} banners
        </div>
      </section>
    </main>
  );
}
