"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Loader2,
  RefreshCw,
  Star,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import {
  reviewsAdminApi,
  type AdminReview,
} from "@/services/api/reviews-admin.api";
import type { PaginationMeta } from "@/types/api";

const PAGE_SIZE = 20;

function productName(value: AdminReview["productId"]) {
  if (typeof value === "string") return value;
  return value?.name || value?.slug || value?._id || "Unknown product";
}

function customerName(value: AdminReview["userId"]) {
  if (typeof value === "string") return value;
  return value?.name || value?.email || value?._id || "Unknown customer";
}

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function AdminRatingsPage() {
  const [items, setItems] = useState<AdminReview[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [rating, setRating] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadRatings = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await reviewsAdminApi.list({
        page,
        limit: PAGE_SIZE,
        status: "APPROVED",
        ...(rating !== "ALL" ? { rating: Number(rating) } : {}),
      });

      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load ratings.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, rating]);

  useEffect(() => {
    void loadRatings();
  }, [loadRatings]);

  const distribution = useMemo(
    () =>
      [5, 4, 3, 2, 1].map((value) => ({
        rating: value,
        count: items.filter((item) => item.rating === value).length,
      })),
    [items],
  );

  const average =
    items.length > 0
      ? items.reduce((sum, item) => sum + item.rating, 0) / items.length
      : 0;

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <Star className="h-6 w-6 text-amber-500" />
            <h1 className="text-2xl font-bold text-gray-900">
              Rating Management
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            View approved product ratings and customer star feedback.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadRatings()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-5">
          <p className="text-sm font-medium text-amber-800">
            Average rating on this page
          </p>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-3xl font-bold text-amber-900">
              {average.toFixed(2)}
            </span>
            <span className="text-amber-600">/ 5</span>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-5">
          <p className="text-sm font-medium text-gray-500">
            Total approved ratings
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {pagination?.total ?? 0}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <h2 className="mb-4 font-semibold text-gray-900">
          Rating distribution on this page
        </h2>
        <div className="space-y-3">
          {distribution.map((item) => (
            <div key={item.rating} className="flex items-center gap-3">
              <span className="w-12 text-sm font-medium text-gray-700">
                {item.rating} stars
              </span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{
                    width: `${items.length ? (item.count / items.length) * 100 : 0}%`,
                  }}
                />
              </div>
              <span className="w-8 text-right text-sm text-gray-500">
                {item.count}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-gray-200 bg-white p-4 sm:flex-row sm:items-end">
        <label className="flex-1">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            Filter by rating
          </span>
          <select
            value={rating}
            onChange={(event) => {
              setRating(event.target.value);
              setPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="ALL">All ratings</option>
            {[5, 4, 3, 2, 1].map((value) => (
              <option key={value} value={value}>
                {value} stars
              </option>
            ))}
          </select>
        </label>
        <p className="text-sm text-gray-500">
          {pagination?.total ?? 0} matching ratings
        </p>
      </section>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex min-h-48 items-center justify-center gap-2 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading ratings...
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-48 items-center justify-center text-sm text-gray-500">
            No approved ratings found.
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map((item) => (
              <article key={item._id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-semibold text-gray-900">
                    {productName(item.productId)}
                  </h3>
                  <span className="text-xs text-gray-500">
                    {dateLabel(item.createdAt)}
                  </span>
                </div>

                <div className="flex items-center gap-1" aria-label={`${item.rating} out of 5 stars`}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-5 w-5 ${
                        star <= item.rating
                          ? "fill-amber-400 text-amber-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                  <span className="ml-2 text-sm font-semibold text-gray-700">
                    {item.rating}/5
                  </span>
                </div>

                <p className="text-sm text-gray-600">
                  Customer: {customerName(item.userId)}
                </p>

                {item.title && (
                  <p className="font-medium text-gray-800">{item.title}</p>
                )}

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                  {item.comment}
                </p>

                {item.verifiedPurchase && (
                  <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                    <ShieldCheck className="h-4 w-4" />
                    Verified purchase
                  </span>
                )}
              </article>
            ))}
          </div>
        )}

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages}
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
