"use client";

import { DataTable } from "@/components/tables";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import apiClient from "@/services/api/client";

type Status =
  | "DRAFT"
  | "SCHEDULED"
  | "READY"
  | "SENDING"
  | "SENT"
  | "PARTIAL"
  | "FAILED"
  | "PAUSED"
  | "ARCHIVED";

type UserStatus = "ACTIVE" | "INACTIVE" | "SUSPENDED" | "BLOCKED";

type Campaign = {
  _id: string;
  name: string;
  description?: string;
  channel: "PUSH";
  status: Status;
  message: string;
  audience?: {
    userStatuses: UserStatus[];
    verifiedEmailOnly: boolean;
    verifiedPhoneOnly: boolean;
  };
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  stats?: {
    recipients: number;
    successful: number;
    failed: number;
    skipped: number;
  };
  createdAt?: string;
};

type CampaignForm = {
  name: string;
  description: string;
  message: string;
  scheduledAt: string;
  userStatuses: UserStatus[];
  verifiedEmailOnly: boolean;
  verifiedPhoneOnly: boolean;
};

type ListResponse = {
  success: boolean;
  data: Campaign[];
  meta?: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
};

const EMPTY_FORM: CampaignForm = {
  name: "",
  description: "",
  message: "",
  scheduledAt: "",
  userStatuses: ["ACTIVE"],
  verifiedEmailOnly: false,
  verifiedPhoneOnly: false,
};

const STATUSES: Status[] = [
  "DRAFT",
  "SCHEDULED",
  "READY",
  "SENDING",
  "SENT",
  "PARTIAL",
  "FAILED",
  "PAUSED",
  "ARCHIVED",
];

const USER_STATUSES: UserStatus[] = [
  "ACTIVE",
  "INACTIVE",
  "SUSPENDED",
  "BLOCKED",
];

function getError(error: unknown): string {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return e.response?.data?.message || e.message || "Something went wrong.";
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function toLocalDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}

function statusClass(status: Status) {
  switch (status) {
    case "READY":
    case "SENT":
      return "bg-emerald-100 text-emerald-700";
    case "SENDING":
    case "SCHEDULED":
      return "bg-blue-100 text-blue-700";
    case "FAILED":
    case "PARTIAL":
      return "bg-red-100 text-red-700";
    case "PAUSED":
    case "ARCHIVED":
      return "bg-slate-200 text-slate-700";
    default:
      return "bg-amber-100 text-amber-700";
  }
}

export default function AdminPushCampaignsPage() {
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [form, setForm] = useState<CampaignForm>(EMPTY_FORM);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | Status>("ALL");

  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get<ListResponse>(
        "/marketing/push-campaigns",
        {
          params: {
            page,
            limit: 20,
            ...(search.trim() ? { search: search.trim() } : {}),
            ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
          },
        },
      );

      setCampaigns(response.data.data || []);
      setTotal(response.data.meta?.total ?? 0);
      setTotalPages(Math.max(1, response.data.meta?.pages ?? 1));
    } catch (err) {
      setError(getError(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  function updateField<K extends keyof CampaignForm>(
    key: K,
    value: CampaignForm[K],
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

  function openEdit(campaign: Campaign) {
    setEditingId(campaign._id);

    setForm({
      name: campaign.name,
      description: campaign.description || "",
      message: campaign.message,
      scheduledAt: toLocalDate(campaign.scheduledAt),
      userStatuses: campaign.audience?.userStatuses?.length
        ? campaign.audience.userStatuses
        : ["ACTIVE"],
      verifiedEmailOnly: campaign.audience?.verifiedEmailOnly ?? false,
      verifiedPhoneOnly: campaign.audience?.verifiedPhoneOnly ?? false,
    });

    setError("");
    setNotice("");
    setShowForm(true);
  }

  function toggleAudienceStatus(value: UserStatus) {
    setForm((current) => {
      const exists = current.userStatuses.includes(value);

      return {
        ...current,
        userStatuses: exists
          ? current.userStatuses.filter((item) => item !== value)
          : [...current.userStatuses, value],
      };
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setSaving(true);
    setError("");
    setNotice("");

    if (form.name.trim().length < 2) {
      setError("Campaign name must contain at least 2 characters.");
      setSaving(false);
      return;
    }

    if (!form.message.trim()) {
      setError("Push notification message is required.");
      setSaving(false);
      return;
    }

    if (form.message.trim().length > 10000) {
      setError("Message cannot exceed 10,000 characters.");
      setSaving(false);
      return;
    }

    if (form.userStatuses.length === 0) {
      setError("Select at least one audience user status.");
      setSaving(false);
      return;
    }

    let scheduledAt: string | undefined;

    if (form.scheduledAt) {
      const date = new Date(form.scheduledAt);

      if (Number.isNaN(date.getTime()) || date <= new Date()) {
        setError("Scheduled time must be in the future.");
        setSaving(false);
        return;
      }

      scheduledAt = date.toISOString();
    }

    const payload = {
      name: form.name.trim(),
      description: form.description.trim(),
      message: form.message.trim(),
      ...(scheduledAt ? { scheduledAt } : {}),
      audience: {
        userStatuses: form.userStatuses,
        verifiedEmailOnly: form.verifiedEmailOnly,
        verifiedPhoneOnly: form.verifiedPhoneOnly,
      },
    };

    try {
      if (editingId) {
        await apiClient.patch(
          `/marketing/push-campaigns/${editingId}`,
          payload,
        );
        setNotice("Push campaign updated successfully.");
      } else {
        await apiClient.post("/marketing/push-campaigns", payload);
        setNotice("Push campaign created successfully.");
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);

      await loadCampaigns();
    } catch (err) {
      setError(getError(err));
    } finally {
      setSaving(false);
    }
  }

  async function changeStatus(campaign: Campaign, status: Status) {
    if (!window.confirm(`Change "${campaign.name}" status to ${status}?`)) {
      return;
    }

    setBusyId(campaign._id);
    setError("");
    setNotice("");

    try {
      await apiClient.patch(
        `/marketing/push-campaigns/${campaign._id}/status`,
        { status },
      );

      setNotice(`Campaign status changed to ${status}.`);
      await loadCampaigns();
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function sendCampaign(campaign: Campaign) {
    if (
      !window.confirm(
        `Send push campaign "${campaign.name}" now? This may notify the selected audience.`,
      )
    ) {
      return;
    }

    setBusyId(campaign._id);
    setError("");
    setNotice("");

    try {
      await apiClient.post(`/marketing/push-campaigns/${campaign._id}/send`);

      setNotice("Push campaign delivery request completed.");
      await loadCampaigns();
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusyId(null);
    }
  }

  async function deleteCampaign(campaign: Campaign) {
    if (!window.confirm(`Permanently delete "${campaign.name}"?`)) {
      return;
    }

    setBusyId(campaign._id);
    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/marketing/push-campaigns/${campaign._id}`);

      setNotice("Push campaign deleted successfully.");

      if (campaigns.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        await loadCampaigns();
      }
    } catch (err) {
      setError(getError(err));
    } finally {
      setBusyId(null);
    }
  }

  const activeCount = campaigns.filter((item) =>
    ["READY", "SENDING"].includes(item.status),
  ).length;

  const sentCount = campaigns.filter((item) => item.status === "SENT").length;

  const recipientCount = campaigns.reduce(
    (sum, item) => sum + (item.stats?.recipients ?? 0),
    0,
  );

  const canEdit = (status: Status) =>
    ["DRAFT", "SCHEDULED", "PAUSED"].includes(status);

  const canSend = (status: Status) =>
    ["DRAFT", "READY", "PAUSED"].includes(status);

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Push Campaigns</h1>
          <p className="mt-1 text-sm text-slate-500">
            Create, schedule and manage push notification campaigns.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-700"
        >
          + Create Push Campaign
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
        <StatCard label="Total Campaigns" value={total} />
        <StatCard label="Ready / Sending" value={activeCount} />
        <StatCard label="Sent Campaigns" value={sentCount} />
        <StatCard label="Recipients on This Page" value={recipientCount} />
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="mb-4 flex flex-col gap-3 md:flex-row">
          <input
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search campaign name or description..."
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
            {STATUSES.map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => void loadCampaigns()}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Refresh
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-sm text-slate-500">
            Loading push campaigns...
          </div>
        ) : campaigns.length === 0 ? (
          <div className="py-12 text-center">
            <p className="font-medium text-slate-700">
              No push campaigns found
            </p>
            <p className="mt-1 text-sm text-slate-500">
              Create a campaign or change your filters.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <DataTable
                data={campaigns}
                getRowKey={(campaign, rowIndex) =>
                  String(campaign._id ?? rowIndex)
                }
                className="min-w-[1150px]"
                columns={[
                  {
                    key: "column-1",
                    header: "Campaign",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (campaign, rowIndex) => (
                      <div>
                        <p className="font-semibold text-slate-900">
                          {campaign.name}
                        </p>
                        <p className="mt-1 max-w-[230px] truncate text-xs text-slate-500">
                          {campaign.description || campaign.message}
                        </p>
                        <p className="mt-1 text-xs text-slate-400">
                          Created: {formatDate(campaign.createdAt)}
                        </p>
                      </div>
                    ),
                  },
                  {
                    key: "column-2",
                    header: "Audience",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (campaign, rowIndex) => (
                      <div>
                        <p className="text-xs font-medium text-slate-700">
                          {campaign.audience?.userStatuses?.join(", ") ||
                            "ACTIVE"}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {campaign.audience?.verifiedPhoneOnly
                            ? "Verified phone only"
                            : "Phone verification: Any"}
                        </p>
                      </div>
                    ),
                  },
                  {
                    key: "column-3",
                    header: "Delivery Stats",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (campaign, rowIndex) => (
                      <div>
                        <p className="font-medium text-slate-800">
                          {campaign.stats?.successful ?? 0} successful
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {campaign.stats?.recipients ?? 0} recipients
                        </p>
                        <p className="mt-1 text-xs text-red-600">
                          {campaign.stats?.failed ?? 0} failed ·{" "}
                          {campaign.stats?.skipped ?? 0} skipped
                        </p>
                      </div>
                    ),
                  },
                  {
                    key: "column-4",
                    header: "Schedule",
                    className: "px-3 py-4 text-xs text-slate-600",
                    headerClassName: "px-3 py-3",
                    cell: (campaign, rowIndex) => (
                      <div>{formatDate(campaign.scheduledAt)}</div>
                    ),
                  },
                  {
                    key: "column-5",
                    header: "Status",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3",
                    cell: (campaign, rowIndex) => (
                      <div>
                        <span
                          className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(campaign.status)}`}
                        >
                          {campaign.status}
                        </span>
                      </div>
                    ),
                  },
                  {
                    key: "column-6",
                    header: "Actions",
                    className: "px-3 py-4",
                    headerClassName: "px-3 py-3 text-right",
                    cell: (campaign, rowIndex) => (
                      <div>
                        <div className="flex flex-wrap justify-end gap-2">
                          {canEdit(campaign.status) && (
                            <button
                              type="button"
                              onClick={() => openEdit(campaign)}
                              className="rounded-md border border-slate-300 px-2.5 py-1.5 text-xs font-medium hover:bg-slate-100"
                            >
                              Edit
                            </button>
                          )}

                          {canSend(campaign.status) && (
                            <button
                              type="button"
                              disabled={busyId === campaign._id}
                              onClick={() => void sendCampaign(campaign)}
                              className="rounded-md bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-blue-700 disabled:opacity-50"
                            >
                              Send
                            </button>
                          )}

                          {["DRAFT", "SCHEDULED", "READY"].includes(
                            campaign.status,
                          ) && (
                            <button
                              type="button"
                              disabled={busyId === campaign._id}
                              onClick={() =>
                                void changeStatus(campaign, "PAUSED")
                              }
                              className="rounded-md border border-amber-300 px-2.5 py-1.5 text-xs font-medium text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                            >
                              Pause
                            </button>
                          )}

                          {campaign.status === "PAUSED" && (
                            <button
                              type="button"
                              disabled={busyId === campaign._id}
                              onClick={() =>
                                void changeStatus(campaign, "READY")
                              }
                              className="rounded-md border border-emerald-300 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                            >
                              Ready
                            </button>
                          )}

                          {!["SENDING", "SENT", "PARTIAL"].includes(
                            campaign.status,
                          ) && (
                            <button
                              type="button"
                              disabled={busyId === campaign._id}
                              onClick={() => void deleteCampaign(campaign)}
                              className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    ),
                  },
                ]}
              />
            </div>

            <div className="mt-4 flex flex-col justify-between gap-3 border-t border-slate-100 pt-4 text-sm sm:flex-row sm:items-center">
              <p className="text-slate-500">
                {total} campaign(s) · Page {page} of {totalPages}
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
                  {editingId ? "Edit Push Campaign" : "Create Push Campaign"}
                </h2>
                <p className="mt-1 text-xs text-slate-500">
                  Configure notification content, audience and schedule.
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
                <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                  Campaign Name *
                  <input
                    required
                    minLength={2}
                    maxLength={150}
                    value={form.name}
                    onChange={(event) =>
                      updateField("name", event.target.value)
                    }
                    placeholder="New Product Announcement"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                  Description
                  <textarea
                    rows={2}
                    maxLength={2000}
                    value={form.description}
                    onChange={(event) =>
                      updateField("description", event.target.value)
                    }
                    placeholder="Internal campaign description..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                  Push Notification Message *
                  <textarea
                    required
                    rows={5}
                    maxLength={10000}
                    value={form.message}
                    onChange={(event) =>
                      updateField("message", event.target.value)
                    }
                    placeholder="Write the notification message..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <span className="block text-xs font-normal text-slate-500">
                    {form.message.length}/10000 characters
                  </span>
                </label>

                <div className="space-y-2 md:col-span-2">
                  <p className="text-sm font-medium text-slate-700">
                    Audience User Status *
                  </p>

                  <div className="flex flex-wrap gap-4">
                    {USER_STATUSES.map((status) => (
                      <label
                        key={status}
                        className="flex items-center gap-2 text-sm text-slate-700"
                      >
                        <input
                          type="checkbox"
                          checked={form.userStatuses.includes(status)}
                          onChange={() => toggleAudienceStatus(status)}
                          className="h-4 w-4 rounded border-slate-300"
                        />
                        {status}
                      </label>
                    ))}
                  </div>
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.verifiedEmailOnly}
                    onChange={(event) =>
                      updateField("verifiedEmailOnly", event.target.checked)
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Verified email only
                </label>

                <label className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.verifiedPhoneOnly}
                    onChange={(event) =>
                      updateField("verifiedPhoneOnly", event.target.checked)
                    }
                    className="h-4 w-4 rounded border-slate-300"
                  />
                  Verified phone only
                </label>

                <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                  Schedule At
                  <input
                    type="datetime-local"
                    value={form.scheduledAt}
                    onChange={(event) =>
                      updateField("scheduledAt", event.target.value)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2"
                  />
                  <span className="block text-xs font-normal text-slate-500">
                    Leave empty to create a draft campaign. Scheduled time must
                    be in the future.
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
                      : "Create Campaign"}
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
