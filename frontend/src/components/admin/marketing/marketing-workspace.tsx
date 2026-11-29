"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "@/services/api/client";
import {
  Activity, AlertCircle, BarChart3, CheckCircle2, Loader2,
  Plus, RefreshCw, Search, Send, Trash2, X, Edit3
} from "lucide-react";

type Section =
  | "banners" | "campaigns" | "email-campaigns"
  | "sms-campaigns" | "push-campaigns" | "coupons"
  | "discounts" | "promotions" | "flash-sales"
  | "gift-cards" | "analytics";

type Row = Record<string, unknown>;

type Config = {
  title: string;
  description: string;
  endpoint: string;
  statuses: string[];
  statusEndpoint?: boolean;
  canSend?: boolean;
  example: Row;
};

const future = (days: number) =>
  new Date(Date.now() + days * 86400000).toISOString();

const configs: Record<Exclude<Section, "analytics">, Config> = {
  banners: {
    title: "Banners",
    description: "Manage homepage and storefront promotional banners.",
    endpoint: "/marketing/banners",
    statuses: ["DRAFT", "SCHEDULED", "ACTIVE", "INACTIVE", "ARCHIVED"],
    example: {
      title: "Summer Collection",
      imageUrl: "https://example.com/banner.jpg",
      altText: "Summer Collection",
      targetUrl: "https://example.com/collections/summer",
      placement: "homepage",
      status: "DRAFT",
      sortOrder: 0,
      startsAt: future(1),
      endsAt: future(30)
    }
  },
  campaigns: {
    title: "Campaigns",
    description: "Create and manage general marketing campaigns.",
    endpoint: "/marketing/campaigns",
    statuses: ["DRAFT", "READY", "PAUSED", "ARCHIVED"],
    statusEndpoint: true,
    example: {
      name: "Seasonal Campaign",
      description: "Seasonal promotion",
      message: "Discover our latest offers."
    }
  },
  "email-campaigns": {
    title: "Email Campaigns",
    description: "Manage email campaigns and delivery.",
    endpoint: "/marketing/email-campaigns",
    statuses: ["DRAFT", "SCHEDULED", "READY", "SENDING", "SENT", "PARTIAL", "FAILED", "PAUSED", "ARCHIVED"],
    statusEndpoint: true,
    canSend: true,
    example: {
      name: "Welcome Offer",
      subject: "Welcome to NOPTRIX",
      message: "Thank you for joining NOPTRIX.",
      description: "Welcome email campaign"
    }
  },
  "sms-campaigns": {
    title: "SMS Campaigns",
    description: "Manage SMS campaigns and delivery.",
    endpoint: "/marketing/sms-campaigns",
    statuses: ["DRAFT", "SCHEDULED", "READY", "SENDING", "SENT", "PARTIAL", "FAILED", "PAUSED", "ARCHIVED"],
    statusEndpoint: true,
    canSend: true,
    example: {
      name: "Flash Offer SMS",
      message: "Your exclusive NOPTRIX offer is waiting."
    }
  },
  "push-campaigns": {
    title: "Push Campaigns",
    description: "Manage push notification campaigns.",
    endpoint: "/marketing/push-campaigns",
    statuses: ["DRAFT", "SCHEDULED", "READY", "SENDING", "SENT", "PARTIAL", "FAILED", "PAUSED", "ARCHIVED"],
    statusEndpoint: true,
    canSend: true,
    example: {
      name: "New Arrivals",
      message: "Explore the latest arrivals on NOPTRIX."
    }
  },
  coupons: {
    title: "Coupons",
    description: "Create and manage discount coupon codes.",
    endpoint: "/coupons",
    statuses: ["ACTIVE", "INACTIVE"],
    example: {
      code: "WELCOME10",
      description: "Welcome discount",
      discountType: "PERCENTAGE",
      discountValue: 10,
      minimumOrderAmount: 0,
      usageLimit: 100,
      usageLimitPerUser: 1,
      startsAt: future(0),
      expiresAt: future(30),
      status: "ACTIVE"
    }
  },
  discounts: {
    title: "Discounts",
    description: "Manage automatic product and category discounts.",
    endpoint: "/discounts",
    statuses: ["ACTIVE", "INACTIVE"],
    example: {
      name: "Summer Discount",
      description: "Seasonal discount",
      type: "PERCENTAGE",
      value: 10,
      minimumOrderAmount: 0,
      targetType: "ALL",
      startsAt: future(0),
      endsAt: future(30),
      priority: 1,
      status: "ACTIVE"
    }
  },
  promotions: {
    title: "Promotions",
    description: "Manage promotional offers and schedules.",
    endpoint: "/promotions",
    statuses: ["DRAFT", "ACTIVE", "PAUSED", "ARCHIVED"],
    statusEndpoint: true,
    example: {
      title: "New Year Promotion",
      slug: "new-year-promotion",
      description: "New year special offer",
      type: "PERCENTAGE",
      value: 15,
      currency: "SAR",
      minOrderAmount: 0,
      startsAt: future(1),
      endsAt: future(30),
      applicableProductIds: [],
      applicableCategoryIds: [],
      isStackable: false
    }
  },
  "flash-sales": {
    title: "Flash Sales",
    description: "Schedule limited-time product sales.",
    endpoint: "/flash-sales",
    statuses: ["DRAFT", "ACTIVE", "INACTIVE"],
    example: {
      name: "Weekend Flash Sale",
      description: "Limited-time sale",
      startsAt: future(1),
      endsAt: future(2),
      products: [
        {
          productId: "REPLACE_WITH_PRODUCT_OBJECT_ID",
          salePrice: 99,
          quantityLimit: 20
        }
      ],
      status: "DRAFT",
      priority: 1
    }
  },
  "gift-cards": {
    title: "Gift Cards",
    description: "Issue and manage customer gift cards.",
    endpoint: "/gift-cards",
    statuses: ["ACTIVE", "INACTIVE", "DEPLETED"],
    example: {
      initialBalance: 100,
      currency: "SAR",
      expiresAt: future(365),
      recipientEmail: "customer@example.com",
      recipientName: "Customer",
      note: "Promotional gift card"
    }
  }
};

function isObject(value: unknown): value is Row {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function extractRows(value: unknown): Row[] {
  if (!isObject(value)) return [];
  const data = value.data;
  if (Array.isArray(data)) return data.filter(isObject);
  if (isObject(data) && Array.isArray(data.items)) {
    return data.items.filter(isObject);
  }
  return [];
}

function recordId(row: Row): string {
  return String(row._id ?? row.id ?? "");
}

function displayName(row: Row): string {
  return String(
    row.name ?? row.title ?? row.code ?? row.slug ?? row.subject ?? recordId(row)
  );
}

function displayDate(value: unknown): string {
  if (!value) return "—";
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleString();
}

function statusOf(row: Row): string {
  return String(row.status ?? "—");
}

function Editor({
  value,
  onChange,
  onClose,
  onSave,
  saving
}: {
  value: string;
  onChange: (value: string) => void;
  onClose: () => void;
  onSave: () => void;
  saving: boolean;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-2xl rounded-2xl border border-gray-200 bg-white p-5 shadow-xl dark:border-gray-800 dark:bg-gray-950">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Record Editor</h2>
          <button onClick={onClose} type="button" aria-label="Close editor">
            <X size={20} />
          </button>
        </div>
        <p className="mb-2 text-xs text-gray-500">
          Enter a valid JSON object matching the backend validation schema.
        </p>
        <textarea
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          rows={18}
          className="w-full rounded-xl border border-gray-300 bg-gray-50 p-3 font-mono text-xs text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-black dark:text-gray-100"
        />
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={onClose} type="button" className="rounded-lg border px-4 py-2 text-sm dark:border-gray-700">
            Cancel
          </button>
          <button onClick={onSave} disabled={saving} type="button" className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 dark:bg-white dark:text-black">
            {saving ? "Saving..." : "Save Record"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MarketingWorkspace({ section }: { section: Section }) {
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editorValue, setEditorValue] = useState("{}");

  const config = section === "analytics" ? null : configs[section];

  const load = useCallback(async () => {
    if (!config) return;
    setLoading(true);
    setError("");
    try {
      const response = await apiClient.get<unknown>(config.endpoint, {
        params: { page: 1, limit: 100 }
      });
      setRows(extractRows(response.data));
    } catch (err) {
      setRows([]);
      const message =
        isObject(err) && isObject(err.response) && isObject(err.response.data)
          ? String(err.response.data.message ?? "Unable to load marketing records.")
          : "Unable to load marketing records. Check API access and backend status.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [config]);

  useEffect(() => {
    if (section !== "analytics") void load();
  }, [section, load]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return rows.filter((row) => {
      const matchesSearch =
        !term || JSON.stringify(row).toLowerCase().includes(term);
      const matchesStatus =
        statusFilter === "ALL" || statusOf(row) === statusFilter;
      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  const openCreate = () => {
    if (!config) return;
    setEditingId(null);
    setEditorValue(JSON.stringify(config.example, null, 2));
    setEditorOpen(true);
    setError("");
    setNotice("");
  };

  const openEdit = (row: Row) => {
    const clean = { ...row };
    delete clean._id;
    delete clean.__v;
    delete clean.createdAt;
    delete clean.updatedAt;
    setEditingId(recordId(row));
    setEditorValue(JSON.stringify(clean, null, 2));
    setEditorOpen(true);
    setError("");
    setNotice("");
  };

  const saveRecord = async () => {
    if (!config) return;
    let payload: unknown;
    try {
      payload = JSON.parse(editorValue);
    } catch {
      setError("Invalid JSON. Please correct the record before saving.");
      return;
    }
    if (!isObject(payload)) {
      setError("The request body must be a JSON object.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      if (editingId) {
        await apiClient.patch(`${config.endpoint}/${editingId}`, payload);
        setNotice("Record updated successfully.");
      } else {
        await apiClient.post(config.endpoint, payload);
        setNotice("Record created successfully.");
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      const message =
        isObject(err) && isObject(err.response) && isObject(err.response.data)
          ? String(err.response.data.message ?? "Unable to save record.")
          : "Unable to save record. Check the required fields and permissions.";
      setError(message);
    } finally {
      setSaving(false);
    }
  };

  const deleteRecord = async (row: Row) => {
    if (!config) return;
    const id = recordId(row);
    if (!id || !window.confirm(`Delete "${displayName(row)}"? This action cannot be undone.`)) return;
    setError("");
    setNotice("");
    try {
      await apiClient.delete(`${config.endpoint}/${id}`);
      setNotice("Record deleted successfully.");
      await load();
    } catch {
      setError("Unable to delete this record. Check permissions and record status.");
    }
  };

  const changeStatus = async (row: Row, status: string) => {
    if (!config) return;
    const id = recordId(row);
    if (!id) return;
    setError("");
    setNotice("");
    try {
      const body = { status };
      if (config.statusEndpoint) {
        await apiClient.patch(`${config.endpoint}/${id}/status`, body);
      } else {
        await apiClient.patch(`${config.endpoint}/${id}`, body);
      }
      setNotice("Status updated successfully.");
      await load();
    } catch {
      setError("Unable to update status. Check the allowed status transitions.");
    }
  };

  const sendCampaign = async (row: Row) => {
    if (!config) return;
    const id = recordId(row);
    if (!id || !window.confirm(`Send campaign "${displayName(row)}" now?`)) return;
    setError("");
    setNotice("");
    try {
      await apiClient.post(`${config.endpoint}/${id}/send`);
      setNotice("Campaign delivery request completed.");
      await load();
    } catch (err) {
      const message =
        isObject(err) && isObject(err.response) && isObject(err.response.data)
          ? String(err.response.data.message ?? "Campaign could not be sent.")
          : "Campaign could not be sent. Check campaign status, schedule, consent, and provider configuration.";
      setError(message);
    }
  };

  if (section === "analytics") {
    return <MarketingAnalytics />;
  }

  if (!config) return null;

  return (
    <main className="min-h-full bg-gray-50 p-5 md:p-8 dark:bg-black">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500">
              <Activity size={16} /> Marketing
            </div>
            <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{config.title}</h1>
            <p className="mt-2 text-sm text-gray-500">{config.description}</p>
          </div>
          <div className="flex gap-2">
            <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-950">
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button onClick={openCreate} className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white dark:bg-white dark:text-black">
              <Plus size={16} /> Create
            </button>
          </div>
        </header>

        {error && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} /> {error}
          </div>
        )}
        {notice && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
            <CheckCircle2 size={18} /> {notice}
          </div>
        )}

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Metric label="Total Records" value={rows.length} />
          <Metric label="Active Records" value={rows.filter((r) => statusOf(r) === "ACTIVE" || statusOf(r) === "SENT").length} />
          <Metric label="Draft Records" value={rows.filter((r) => statusOf(r) === "DRAFT").length} />
        </div>

        <div className="mb-4 flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search size={17} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search records..." className="w-full rounded-xl border border-gray-200 bg-white py-3 pl-10 pr-4 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white" />
          </div>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white">
            <option value="ALL">All statuses</option>
            {config.statuses.map((status) => <option key={status} value={status}>{status}</option>)}
          </select>
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
          <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4 dark:border-gray-800">
            <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Marketing Records</h2>
            <span className="text-xs text-gray-500">{filteredRows.length} records</span>
          </div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-gray-500"><Loader2 size={18} className="animate-spin" /> Loading records...</div>
          ) : filteredRows.length === 0 ? (
            <div className="p-12 text-center text-sm text-gray-500">No records found.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left text-sm">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500 dark:bg-gray-900">
                  <tr>
                    <th className="px-5 py-3">Name</th>
                    <th className="px-5 py-3">Status</th>
                    <th className="px-5 py-3">Created</th>
                    <th className="px-5 py-3">Updated</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                  {filteredRows.map((row) => (
                    <tr key={recordId(row)} className="hover:bg-gray-50 dark:hover:bg-gray-900">
                      <td className="px-5 py-4">
                        <div className="font-semibold text-gray-900 dark:text-white">{displayName(row)}</div>
                        <div className="mt-1 max-w-xs truncate text-xs text-gray-500">{recordId(row)}</div>
                      </td>
                      <td className="px-5 py-4">
                        <select aria-label={`Change status for ${displayName(row)}`} value={statusOf(row)} onChange={(e) => void changeStatus(row, e.target.value)} className="rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-xs dark:border-gray-700 dark:bg-gray-950 dark:text-white">
                          {config.statuses.map((status) => <option key={status} value={status}>{status}</option>)}
                          {!config.statuses.includes(statusOf(row)) && <option value={statusOf(row)}>{statusOf(row)}</option>}
                        </select>
                      </td>
                      <td className="px-5 py-4 text-xs text-gray-500">{displayDate(row.createdAt)}</td>
                      <td className="px-5 py-4 text-xs text-gray-500">{displayDate(row.updatedAt)}</td>
                      <td className="px-5 py-4">
                        <div className="flex justify-end gap-2">
                          {config.canSend && (
                            <button onClick={() => void sendCampaign(row)} title="Send campaign" className="rounded-lg border border-gray-200 p-2 text-blue-600 hover:bg-blue-50 dark:border-gray-700">
                              <Send size={16} />
                            </button>
                          )}
                          <button onClick={() => openEdit(row)} title="Edit record" className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-100 dark:border-gray-700 dark:text-gray-300">
                            <Edit3 size={16} />
                          </button>
                          <button onClick={() => void deleteRecord(row)} title="Delete record" className="rounded-lg border border-gray-200 p-2 text-red-600 hover:bg-red-50 dark:border-gray-700">
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
        <p className="mt-4 text-xs text-gray-400">
          Data is loaded from the configured NOPTRIX backend API. Actions are subject to backend permissions and validation.
        </p>
      </div>

      {editorOpen && (
        <Editor
          value={editorValue}
          onChange={setEditorValue}
          onClose={() => setEditorOpen(false)}
          onSave={() => void saveRecord()}
          saving={saving}
        />
      )}
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
      <p className="text-xs text-gray-500">{label}</p>
      <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{value.toLocaleString()}</p>
    </div>
  );
}

function MarketingAnalytics() {
  const endpoints = [
    ["Banners", "/marketing/banners"],
    ["Campaigns", "/marketing/campaigns"],
    ["Email Campaigns", "/marketing/email-campaigns"],
    ["SMS Campaigns", "/marketing/sms-campaigns"],
    ["Push Campaigns", "/marketing/push-campaigns"],
    ["Coupons", "/coupons"],
    ["Discounts", "/discounts"],
    ["Promotions", "/promotions"],
    ["Flash Sales", "/flash-sales"],
    ["Gift Cards", "/gift-cards"]
  ] as const;

  const [counts, setCounts] = useState<{ label: string; total: number; active: number; error?: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const results = await Promise.all(endpoints.map(async ([label, endpoint]) => {
      try {
        const response = await apiClient.get<unknown>(endpoint, { params: { page: 1, limit: 100 } });
        const records = extractRows(response.data);
        return {
          label,
          total: records.length,
          active: records.filter((row) => ["ACTIVE", "SENT", "READY"].includes(statusOf(row))).length
        };
      } catch {
        return { label, total: 0, active: 0, error: "Unavailable" };
      }
    }));
    setCounts(results);
    setLastUpdated(new Date().toLocaleString());
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const total = counts.reduce((sum, item) => sum + item.total, 0);
  const active = counts.reduce((sum, item) => sum + item.active, 0);
  const unavailable = counts.filter((item) => item.error).length;

  return (
    <main className="min-h-full bg-gray-50 p-5 md:p-8 dark:bg-black">
      <div className="mx-auto max-w-[1500px]">
        <header className="mb-7 flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-sm text-gray-500"><BarChart3 size={16} /> Marketing</div>
            <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">Marketing Analytics</h1>
            <p className="mt-2 text-sm text-gray-500">Overview of records available from Marketing APIs.</p>
          </div>
          <button onClick={() => void load()} disabled={loading} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm dark:border-gray-800 dark:bg-gray-950">
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} /> Refresh
          </button>
        </header>

        <div className="mb-5 grid gap-3 sm:grid-cols-3">
          <Metric label="Total Marketing Records" value={total} />
          <Metric label="Active / Ready / Sent" value={active} />
          <Metric label="Unavailable APIs" value={unavailable} />
        </div>

        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-950">
          <div className="border-b border-gray-100 px-5 py-4 text-sm font-semibold dark:border-gray-800">Module Overview</div>
          {loading ? (
            <div className="flex items-center justify-center gap-2 p-12 text-sm text-gray-500"><Loader2 size={18} className="animate-spin" /> Loading analytics...</div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {counts.map((item) => (
                <div key={item.label} className="flex items-center justify-between gap-4 px-5 py-4">
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.label}</p>
                    {item.error && <p className="mt-1 text-xs text-red-500">API unavailable or access denied</p>}
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-semibold text-gray-900 dark:text-white">{item.error ? "—" : item.total}</p>
                    <p className="text-xs text-gray-500">{item.error ? "Unavailable" : `${item.active} active`}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
        <p className="mt-4 text-xs text-gray-400">Last updated: {lastUpdated || "—"}. Revenue, conversion, and campaign ROI are not exposed by these list endpoints and are not estimated here.</p>
      </div>
    </main>
  );
}
