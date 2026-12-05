"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Package,
  Search,
} from "lucide-react";
import { DataTable, type DataTableColumn } from "@/components/tables";

import {
  sellerProductsAdminApi,
  type SellerProductSubmission,
  type PendingSellerDeliveryRequest,
} from "@/services/api/seller-products-admin.api";

function message(error: unknown): string {
  if (
    typeof error === "object" &&
    error !== null &&
    "response" in error
  ) {
    const data = (
      error as {
        response?: { data?: { message?: string } };
      }
    ).response?.data;

    if (data?.message) return data.message;
  }

  return error instanceof Error ? error.message : "Request failed";
}

function idOf(value: unknown): string {
  if (typeof value === "string") return value;
  if (value && typeof value === "object" && "_id" in value) {
    return String((value as { _id?: unknown })._id ?? "");
  }
  return "";
}

function nameOf(value: unknown): string {
  if (value && typeof value === "object") {
    const item = value as {
      name?: string;
      businessName?: string;
      sellerCode?: string;
    };
    return item.name || item.businessName || item.sellerCode || "—";
  }
  return "—";
}

export default function AdminSellerProductsPage() {
  const [items, setItems] = useState<SellerProductSubmission[]>([]);
  const [deliveryRequests, setDeliveryRequests] = useState<PendingSellerDeliveryRequest[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [submissions, requests] = await Promise.all([
        sellerProductsAdminApi.pending(),
        sellerProductsAdminApi.pendingDeliveryRequests(),
      ]);
      setItems(submissions);
      setDeliveryRequests(requests);
    } catch (err) {
      setError(message(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function review(
    item: SellerProductSubmission,
    decision: "APPROVED" | "REJECTED",
  ) {
    let rejectionReason: string | undefined;

    if (decision === "REJECTED") {
      const value = window.prompt("Enter rejection reason:");
      if (!value?.trim()) return;
      rejectionReason = value.trim();
    }

    if (!window.confirm(`Confirm ${decision.toLowerCase()}?`)) return;

    setBusyId(item._id);
    setNotice("");
    setError("");

    try {
      await sellerProductsAdminApi.review(
        item._id,
        decision,
        rejectionReason,
      );
      setNotice(`Product ${decision.toLowerCase()} successfully.`);
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusyId("");
    }
  }

  async function reviewDeliveryRequest(
    submission: PendingSellerDeliveryRequest,
    request: NonNullable<PendingSellerDeliveryRequest["deliveryMethodRequests"]>[number],
    decision: "APPROVED" | "REJECTED",
  ) {
    let rejectionReason: string | undefined;
    if (decision === "REJECTED") {
      const value = window.prompt("Enter delivery request rejection reason:");
      if (!value?.trim()) return;
      rejectionReason = value.trim();
    }
    if (!window.confirm(`Confirm ${decision.toLowerCase()} delivery method request?`)) return;

    const busyKey = `${submission._id}:${request._id}`;
    setBusyId(busyKey);
    setError("");
    setNotice("");

    try {
      await sellerProductsAdminApi.reviewDeliveryRequest(
        submission._id,
        request._id,
        decision,
        rejectionReason,
      );
      setNotice(`Delivery method request ${decision.toLowerCase()} successfully.`);
      await load();
    } catch (err) {
      setError(message(err));
    } finally {
      setBusyId("");
    }
  }

  const pendingDeliveryRows = deliveryRequests.flatMap((submission) =>
    (submission.deliveryMethodRequests ?? [])
      .filter((request) => request.status === "PENDING")
      .map((request) => ({
        submission,
        request,
        product: nameOf(submission.productId),
        seller: nameOf(submission.sellerId),
        method: typeof request.methodId === "string"
          ? request.methodId
          : `${request.methodId.name ?? request.methodId.code ?? "Delivery method"}${request.methodId.code ? ` (${request.methodId.code})` : ""}`,
      })),
  );

  const deliveryColumns: DataTableColumn<(typeof pendingDeliveryRows)[number]>[] = [
    { key: "product", header: "Product", cell: (row) => row.product, className: "font-medium" },
    { key: "seller", header: "Seller", cell: (row) => row.seller },
    { key: "method", header: "Requested method", cell: (row) => row.method },
    {
      key: "date",
      header: "Requested",
      cell: (row) => new Date(row.request.requestedAt).toLocaleDateString(),
    },
    {
      key: "actions",
      header: "Actions",
      cell: (row) => {
        const busyKey = `${row.submission._id}:${row.request._id}`;
        return (
          <div className="flex flex-wrap gap-2">
            <button
              disabled={busyId === busyKey}
              onClick={() => void reviewDeliveryRequest(row.submission, row.request, "APPROVED")}
              className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-2 text-white disabled:opacity-50"
            >
              <CheckCircle2 className="h-4 w-4" /> Approve
            </button>
            <button
              disabled={busyId === busyKey}
              onClick={() => void reviewDeliveryRequest(row.submission, row.request, "REJECTED")}
              className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-2 text-white disabled:opacity-50"
            >
              <XCircle className="h-4 w-4" /> Reject
            </button>
          </div>
        );
      },
    },
  ];

  const filtered = items.filter((item) => {
    const text = [
      nameOf(item.sellerId),
      nameOf(item.productId),
      idOf(item.productId),
      item._id,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

  const columns: DataTableColumn<SellerProductSubmission>[] = [
    { key: "product", header: "Product", cell: (item) => nameOf(item.productId), className: "font-medium" },
    { key: "seller", header: "Seller", cell: (item) => nameOf(item.sellerId) },
    { key: "submission", header: "Submission ID", cell: (item) => item._id, className: "font-mono text-xs" },
    {
      key: "date",
      header: "Date",
      cell: (item) => item.createdAt ? new Date(item.createdAt).toLocaleDateString() : "—",
    },
    {
      key: "actions",
      header: "Actions",
      cell: (item) => (
        <div className="flex gap-2">
          <button
            disabled={busyId === item._id}
            onClick={() => void review(item, "APPROVED")}
            className="inline-flex items-center gap-1 rounded-md bg-green-600 px-3 py-2 text-white disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            Approve
          </button>
          <button
            disabled={busyId === item._id}
            onClick={() => void review(item, "REJECTED")}
            className="inline-flex items-center gap-1 rounded-md bg-red-600 px-3 py-2 text-white disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>
        </div>
      ),
    },
  ];

  return (
    <main className="space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Seller Products</h1>
          <p className="text-sm text-muted-foreground">
            Review products submitted by sellers.
          </p>
        </div>

        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Pending submissions</p>
          <p className="mt-2 text-2xl font-bold">{items.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Filtered results</p>
          <p className="mt-2 text-2xl font-bold">{filtered.length}</p>
        </div>
        <div className="rounded-xl border bg-card p-4">
          <p className="text-sm text-muted-foreground">Review queue</p>
          <p className="mt-2 text-2xl font-bold">
            {loading ? "Loading" : "Ready"}
          </p>
        </div>
      </section>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search seller or product..."
          className="w-full rounded-lg border bg-background py-2 pl-9 pr-3"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      {notice && (
        <p className="rounded-lg border border-green-300 bg-green-50 p-3 text-sm text-green-700">
          {notice}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border">
        <div className="flex items-center gap-2 border-b p-4 font-semibold">
          <Package className="h-5 w-5" />
          Pending product submissions
        </div>

        <DataTable
          columns={columns}
          data={filtered}
          loading={loading}
          emptyMessage="No pending seller products found."
          getRowKey={(item, index) => item._id || String(index)}
          className="rounded-none border-0 shadow-none"
        />
      </section>

      <section className="overflow-hidden rounded-xl border">
        <div className="flex items-center justify-between gap-3 border-b p-4">
          <div>
            <h2 className="font-semibold">Minutes Delivery requests</h2>
            <p className="text-sm text-muted-foreground">
              {pendingDeliveryRows.length} pending request(s) awaiting review
            </p>
          </div>
          <span className="rounded-full border px-3 py-1 text-sm">{pendingDeliveryRows.length} pending</span>
        </div>
        <DataTable
          columns={deliveryColumns}
          data={pendingDeliveryRows}
          loading={loading}
          emptyMessage="No pending delivery method requests."
          getRowKey={(row) => `${row.submission._id}:${row.request._id}`}
          className="rounded-none border-0 shadow-none"
        />
      </section>
    </main>
  );
}
