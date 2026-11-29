"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  ShieldCheck,
  Star,
  ThumbsUp,
  XCircle,
} from "lucide-react";
import {
  reviewsAdminApi,
  type AdminReview,
  type ReviewStatus,
} from "@/services/api/reviews-admin.api";
import type { PaginationMeta } from "@/types/api";

const PAGE_SIZE = 20;

const statusStyles: Record<ReviewStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
};

function getName(value: AdminReview["userId"]): string {
  if (typeof value === "string") return value;
  return value?.name || value?.email || value?._id || "Unknown customer";
}

function getProductName(value: AdminReview["productId"]): string {
  if (typeof value === "string") return value;
  return value?.name || value?.slug || value?._id || "Unknown product";
}

function getOrderId(value: AdminReview["orderId"]): string {
  return typeof value === "string" ? value : value?._id || "—";
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReview[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta | null>(null);
  const [status, setStatus] = useState<"ALL" | ReviewStatus>("PENDING");
  const [rating, setRating] = useState("ALL");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [actionId, setActionId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await reviewsAdminApi.list({
        page,
        limit: PAGE_SIZE,
        ...(status !== "ALL" ? { status } : {}),
        ...(rating !== "ALL" ? { rating: Number(rating) } : {}),
      });

      setReviews(result.items);
      setPagination(result.pagination);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Unable to load reviews.";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [page, status, rating]);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function handleModeration(
    review: AdminReview,
    nextStatus: "APPROVED" | "REJECTED",
  ) {
    const action = nextStatus === "APPROVED" ? "approve" : "reject";

    if (!window.confirm(`Are you sure you want to ${action} this review?`)) {
      return;
    }

    setActionId(review._id);
    setNotice("");
    setError("");

    try {
      await reviewsAdminApi.moderate(review._id, nextStatus);
      setNotice(`Review ${action}d successfully.`);
      await loadReviews();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Review moderation failed.",
      );
    } finally {
      setActionId(null);
    }
  }

  const pendingCount = reviews.filter((item) => item.status === "PENDING").length;
  const approvedCount = reviews.filter((item) => item.status === "APPROVED").length;
  const rejectedCount = reviews.filter((item) => item.status === "REJECTED").length;

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <MessageSquare className="h-6 w-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-900">Review Management</h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Review customer feedback and manage review moderation.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadReviews()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-amber-800">Pending on this page</p>
            <MessageSquare className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-amber-900">{pendingCount}</p>
        </div>

        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-emerald-800">Approved on this page</p>
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-emerald-900">{approvedCount}</p>
        </div>

        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-rose-800">Rejected on this page</p>
            <XCircle className="h-5 w-5 text-rose-600" />
          </div>
          <p className="mt-2 text-2xl font-bold text-rose-900">{rejectedCount}</p>
        </div>
      </div>

      <section className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <label className="flex-1">
            <span className="mb-1 block text-sm font-medium text-gray-700">Review status</span>
            <select
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as "ALL" | ReviewStatus);
                setPage(1);
              }}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
            >
              <option value="PENDING">Pending</option>
              <option value="APPROVED">Approved</option>
              <option value="REJECTED">Rejected</option>
              <option value="ALL">All statuses</option>
            </select>
          </label>

          <label className="flex-1">
            <span className="mb-1 block text-sm font-medium text-gray-700">Rating</span>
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
                <option key={value} value={value}>{value} stars</option>
              ))}
            </select>
          </label>

          <div className="flex items-center gap-2 text-sm text-gray-500">
            <Search className="h-4 w-4" />
            {pagination?.total ?? 0} total reviews
          </div>
        </div>
      </section>

      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        {loading ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading reviews...
          </div>
        ) : reviews.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-4 text-center">
            <MessageSquare className="mb-3 h-10 w-10 text-gray-300" />
            <h2 className="font-semibold text-gray-800">No reviews found</h2>
            <p className="mt-1 text-sm text-gray-500">
              Try changing the status or rating filter.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {reviews.map((review) => (
              <article key={review._id} className="space-y-3 p-4 sm:p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-semibold text-gray-900">
                        {review.title || "Customer review"}
                      </h2>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[review.status]}`}>
                        {review.status}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${star <= review.rating ? "fill-amber-400 text-amber-400" : "text-gray-300"}`}
                        />
                      ))}
                      <span className="ml-1 text-sm font-medium text-gray-700">
                        {review.rating}/5
                      </span>
                    </div>
                  </div>

                  <span className="text-xs text-gray-500">{formatDate(review.createdAt)}</span>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-700">
                  {review.comment}
                </p>

                <div className="grid grid-cols-1 gap-2 text-xs text-gray-500 sm:grid-cols-2 lg:grid-cols-4">
                  <div>
                    <span className="font-semibold text-gray-700">Customer: </span>
                    {getName(review.userId)}
                  </div>
                  <div>
                    <span className="font-semibold text-gray-700">Product: </span>
                    {getProductName(review.productId)}
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="font-semibold text-gray-700">Purchase: </span>
                    {review.verifiedPurchase ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700">
                        <ShieldCheck className="h-3.5 w-3.5" /> Verified
                      </span>
                    ) : "Not verified"}
                  </div>
                  <div className="flex items-center gap-1">
                    <ThumbsUp className="h-3.5 w-3.5" />
                    {review.helpfulCount} helpful · Order {getOrderId(review.orderId)}
                  </div>
                </div>

                {review.status === "PENDING" && (
                  <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      disabled={actionId !== null}
                      onClick={() => void handleModeration(review, "APPROVED")}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      {actionId === review._id ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Approve
                    </button>

                    <button
                      type="button"
                      disabled={actionId !== null}
                      onClick={() => void handleModeration(review, "REJECTED")}
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} reviews
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!pagination.hasPreviousPage}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={!pagination.hasNextPage}
                onClick={() => setPage((current) => current + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
