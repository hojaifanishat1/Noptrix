"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  RefreshCw,
  Package,
  Search,
} from "lucide-react";

import {
  sellerProductsAdminApi,
  type SellerProductSubmission,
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
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      setItems(await sellerProductsAdminApi.pending());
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

  const filtered = items.filter((item) => {
    const text = [
      nameOf(item.sellerId),
      nameOf(item.productId),
      idOf(item.productId),
      item._id,
    ].join(" ").toLowerCase();

    return text.includes(search.toLowerCase());
  });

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

        {loading ? (
          <p className="p-8 text-center text-muted-foreground">Loading...</p>
        ) : filtered.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">
            No pending seller products found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3">Product</th>
                  <th className="p-3">Seller</th>
                  <th className="p-3">Submission ID</th>
                  <th className="p-3">Date</th>
                  <th className="p-3">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => (
                  <tr key={item._id} className="border-t">
                    <td className="p-3 font-medium">
                      {nameOf(item.productId)}
                    </td>
                    <td className="p-3">{nameOf(item.sellerId)}</td>
                    <td className="p-3 font-mono text-xs">{item._id}</td>
                    <td className="p-3">
                      {item.createdAt
                        ? new Date(item.createdAt).toLocaleDateString()
                        : "—"}
                    </td>
                    <td className="p-3">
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
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
