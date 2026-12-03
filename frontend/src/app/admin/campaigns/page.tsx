"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api/client";

type CampaignStatus =
  | "DRAFT"
  | "SCHEDULED"
  | "READY"
  | "SENDING"
  | "SENT"
  | "PARTIAL"
  | "FAILED"
  | "PAUSED"
  | "ARCHIVED";

type Campaign = {
  _id: string;
  name: string;
  description?: string;
  subject?: string;
  message: string;
  status: CampaignStatus;
  stats?: {
    recipients: number;
    successful: number;
    failed: number;
    skipped: number;
  };
  createdAt?: string;
};

const emptyForm = {
  name: "",
  subject: "",
  description: "",
  message: "",
};

export default function CampaignsPage() {
  const [items, setItems] = useState<Campaign[]>([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadCampaigns = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get("/marketing/campaigns", {
        params: { page: 1, limit: 100, search: search || undefined },
      });

      setItems(response.data?.data ?? []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load campaigns. Check your access.",
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadCampaigns();
  }, [loadCampaigns]);

  function resetForm() {
    setForm(emptyForm);
    setEditingId(null);
  }

  async function saveCampaign(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (editingId) {
        await apiClient.patch(`/marketing/campaigns/${editingId}`, form);
        setNotice("Campaign updated successfully.");
      } else {
        await apiClient.post("/marketing/campaigns", form);
        setNotice("Campaign created successfully.");
      }

      resetForm();
      await loadCampaigns();
    } catch {
      setError("Unable to save campaign. Check required fields and Owner access.");
    } finally {
      setSaving(false);
    }
  }

  function editCampaign(item: Campaign) {
    setEditingId(item._id);
    setForm({
      name: item.name,
      subject: item.subject ?? "",
      description: item.description ?? "",
      message: item.message,
    });
    setNotice("");
    setError("");
  }

  async function changeStatus(id: string, status: CampaignStatus) {
    setError("");
    setNotice("");

    try {
      await apiClient.patch(`/marketing/campaigns/${id}/status`, { status });
      setNotice("Campaign status updated.");
      await loadCampaigns();
    } catch {
      setError("Unable to update campaign status.");
    }
  }

  async function sendCampaign(id: string) {
    if (!window.confirm("Send this campaign now?")) return;

    setError("");
    setNotice("");

    try {
      await apiClient.post(`/marketing/campaigns/${id}/send`);
      setNotice("Campaign delivery request completed.");
      await loadCampaigns();
    } catch {
      setError("Campaign could not be sent. Check its status and delivery configuration.");
    }
  }

  async function deleteCampaign(id: string) {
    if (!window.confirm("Delete this campaign permanently?")) return;

    setError("");
    setNotice("");

    try {
      await apiClient.delete(`/marketing/campaigns/${id}`);
      setNotice("Campaign deleted.");
      if (editingId === id) resetForm();
      await loadCampaigns();
    } catch {
      setError("Unable to delete campaign.");
    }
  }

  const total = items.length;
  const ready = items.filter((item) => item.status === "READY").length;
  const sent = items.filter((item) => item.status === "SENT").length;
  const drafts = items.filter((item) => item.status === "DRAFT").length;

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="rounded-2xl border border-border bg-gradient-to-r from-card to-primary/[0.035] p-5 shadow-sm sm:p-6">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          Marketing / Campaigns
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">Marketing Campaigns</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Create, manage and send general marketing campaigns.
        </p>
      </header>

      <section className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {[
          ["Total Campaigns", total],
          ["Drafts", drafts],
          ["Ready", ready],
          ["Sent", sent],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
            <p className="text-sm font-medium text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">{value}</p>
          </div>
        ))}
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div role="status" className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </div>
      )}

      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <h2 className="mb-1 text-lg font-semibold tracking-tight text-foreground">
          {editingId ? "Edit Campaign" : "Create Campaign"}
        </h2>
        <p className="mb-4 text-sm text-muted-foreground">
          Configure the campaign content and save it as a draft before sending.
        </p>

        <form onSubmit={saveCampaign} className="grid gap-4 md:grid-cols-2">
          <label className="grid gap-1 text-sm">
            Campaign Name *
            <input
              required
              minLength={2}
              maxLength={150}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="rounded-lg border border-border bg-background p-2.5 text-foreground"
              placeholder="Campaign name"
            />
          </label>

          <label className="grid gap-1 text-sm">
            Email Subject
            <input
              maxLength={300}
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
              className="rounded-lg border border-border bg-background p-2.5 text-foreground"
              placeholder="Optional subject"
            />
          </label>

          <label className="grid gap-1 text-sm md:col-span-2">
            Description
            <input
              maxLength={2000}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="rounded-lg border border-border bg-background p-2.5 text-foreground"
              placeholder="Campaign description"
            />
          </label>

          <label className="grid gap-1 text-sm md:col-span-2">
            Campaign Message *
            <textarea
              required
              minLength={1}
              maxLength={10000}
              rows={5}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className="rounded-lg border border-border bg-background p-3 text-foreground"
              placeholder="Write your campaign message..."
            />
          </label>

          <div className="flex flex-wrap gap-2 md:col-span-2">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-primary px-5 py-2.5 font-semibold text-primary-foreground shadow-sm transition hover:opacity-90 disabled:opacity-50"
            >
              {saving ? "Saving..." : editingId ? "Update Campaign" : "Create Campaign"}
            </button>

            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-lg border px-5 py-2"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold">Campaign List</h2>
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search campaigns..."
            className="rounded-lg border border-border bg-background p-2.5 text-foreground"
          />
        </div>

        {loading ? (
          <p className="py-8 text-center text-gray-500">Loading campaigns...</p>
        ) : items.length === 0 ? (
          <p className="py-8 text-center text-gray-500">No campaigns found.</p>
        ) : (
          <div className="overflow-x-auto">
            <DataTable
              columns={[
                {
                  key: "campaign",
                  header: "Campaign",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return (
                      <>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-xs text-gray-500">
                          {item.subject || "No subject"}
                        </p>
                      </>
                    );
                  },
                },
                {
                  key: "status",
                  header: "Status",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return <>{item.status}</>;
                  },
                },
                {
                  key: "recipients",
                  header: "Recipients",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return <>{item.stats?.recipients ?? 0}</>;
                  },
                },
                {
                  key: "successful",
                  header: "Successful",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return <>{item.stats?.successful ?? 0}</>;
                  },
                },
                {
                  key: "failed",
                  header: "Failed",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return <>{item.stats?.failed ?? 0}</>;
                  },
                },
                {
                  key: "actions",
                  header: "Actions",
                  className: "p-3",
                  headerClassName: "p-3",
                  cell: (item) => {
                    return (
                      <>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => editCampaign(item)}
                            className="rounded border px-2 py-1"
                          >
                            Edit
                          </button>

                          <select
                            aria-label={`Status for ${item.name}`}
                            value={item.status}
                            onChange={(e) =>
                              changeStatus(
                                item._id,
                                e.target.value as CampaignStatus,
                              )
                            }
                            className="rounded border px-2 py-1"
                          >
                            {["DRAFT", "READY", "PAUSED", "ARCHIVED"].map(
                              (status) => (
                                <option key={status} value={status}>
                                  {status}
                                </option>
                              ),
                            )}
                          </select>

                          <button
                            onClick={() => sendCampaign(item._id)}
                            disabled={item.status !== "READY"}
                            className="rounded bg-blue-600 px-2 py-1 text-white disabled:opacity-40"
                          >
                            Send
                          </button>

                          <button
                            onClick={() => deleteCampaign(item._id)}
                            className="rounded border border-red-300 px-2 py-1 text-red-600"
                          >
                            Delete
                          </button>
                        </div>
                      </>
                    );
                  },
                },
              ]}
              data={items}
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
      </section>
    </main>
  );
}
