"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Star, ShieldCheck } from "lucide-react";
import { sellersApi, type Seller } from "@/services/api/sellers.api";
import {
  sellerManagementAdminApi,
  type SellerReviewAdmin,
} from "@/services/api/seller-management-admin.api";
import type { PaginationMeta } from "@/types/api";

const EMPTY: PaginationMeta = {
  page: 1, limit: 20, total: 0, totalPages: 0,
  hasNextPage: false, hasPreviousPage: false,
};

function refName(value: SellerReviewAdmin["productId"] | SellerReviewAdmin["userId"]) {
  if (typeof value === "string") return value;
  return (
    value?.name ||
    (value as Record<string, unknown> | undefined)?.["email"] as string | undefined ||
    value?._id ||
    "—"
  );
}

export default function AdminSellerReviewsPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sellerId, setSellerId] = useState("");
  const [status, setStatus] = useState("");
  const [rating, setRating] = useState("");
  const [items, setItems] = useState<SellerReviewAdmin[]>([]);
  const [pagination, setPagination] = useState(EMPTY);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    sellersApi.list({ page: 1, limit: 100 })
      .then(result => setSellers(result.sellers ?? []))
      .catch(() => setSellers([]));
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await sellerManagementAdminApi.reviews({
        page, limit: 20,
        ...(sellerId ? { sellerId } : {}),
        ...(status ? { status } : {}),
        ...(rating ? { rating: Number(rating) } : {}),
      });
      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load seller reviews.");
    } finally {
      setLoading(false);
    }
  }, [page, sellerId, status, rating]);

  useEffect(() => { void load(); }, [load]);

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><Star className="h-6 w-6" /> Seller Reviews</h1>
          <p className="text-sm text-muted-foreground">Customer reviews grouped by seller-owned products.</p>
        </div>
        <button onClick={() => void load()} disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </header>

      <section className="grid gap-3 rounded-xl border p-4 sm:grid-cols-3">
        <label className="text-sm">Seller
          <select value={sellerId} onChange={e => { setSellerId(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All sellers</option>
            {sellers.map(s => <option key={s._id} value={s._id}>{s.businessName} · {s.sellerCode}</option>)}
          </select>
        </label>
        <label className="text-sm">Review status
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All statuses</option>
            {["PENDING","APPROVED","REJECTED"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="text-sm">Rating
          <select value={rating} onChange={e => { setRating(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All ratings</option>
            {[5,4,3,2,1].map(x => <option key={x} value={x}>{x} stars</option>)}
          </select>
        </label>
      </section>

      <p className="text-sm text-muted-foreground">Total reviews: {pagination.total}</p>
      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-xl border">
        {loading ? <p className="p-10 text-center">Loading reviews...</p>
        : items.length === 0 ? <p className="p-10 text-center text-muted-foreground">No seller reviews found.</p>
        : <div className="divide-y">
          {items.map(review => (
            <article key={review._id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <strong>{review.title || "Customer review"}</strong>
                <span className="rounded-full bg-muted px-3 py-1 text-xs">{review.status}</span>
              </div>
              <div className="flex items-center gap-1 text-amber-500">
                {Array.from({length:5},(_,i) => <Star key={i} className={`h-4 w-4 ${i < review.rating ? "fill-current" : ""}`} />)}
                <span className="ml-1 text-sm text-foreground">{review.rating}/5</span>
              </div>
              <p className="whitespace-pre-wrap text-sm">{review.comment}</p>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                <span>Product: {refName(review.productId)}</span>
                <span>Customer: {refName(review.userId)}</span>
                <span>{review.verifiedPurchase ? <span className="inline-flex items-center gap-1 text-emerald-700"><ShieldCheck className="h-3.5 w-3.5" /> Verified purchase</span> : "Unverified purchase"}</span>
                <span>Helpful: {review.helpfulCount}</span>
                <span>{new Date(review.createdAt).toLocaleString()}</span>
              </div>
            </article>
          ))}
        </div>}
      </section>

      <footer className="flex items-center justify-between">
        <button disabled={!pagination.hasPreviousPage || loading} onClick={() => setPage(p => Math.max(1,p-1))}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Previous</button>
        <span className="text-sm text-muted-foreground">Page {pagination.page} of {Math.max(1,pagination.totalPages)}</span>
        <button disabled={!pagination.hasNextPage || loading} onClick={() => setPage(p => p+1)}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Next</button>
      </footer>
    </main>
  );
}
