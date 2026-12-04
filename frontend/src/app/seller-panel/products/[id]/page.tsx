"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  AlertCircle,
  CalendarDays,
  Edit3,
  Loader2,
  Package,
  Tag,
  Warehouse,
  ClipboardCheck,
} from "lucide-react";

import {
  sellerProductsApi,
  type SellerProduct,
  type SellerProductSubmission,
} from "@/services/api/seller-products.api";

function getCategoryName(
  value: SellerProduct["categoryId"],
): string {
  if (typeof value === "string") return value || "Not assigned";
  return value?.name || value?._id || "Not assigned";
}

function formatDate(value?: string): string {
  if (!value) return "Not available";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    ACTIVE:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    DRAFT:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
    INACTIVE:
      "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300",
    ARCHIVED:
      "bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    PENDING:
      "bg-blue-100 text-blue-700 dark:bg-blue-950/50 dark:text-blue-300",
    APPROVED:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300",
    REJECTED:
      "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-300",
    SUSPENDED:
      "bg-orange-100 text-orange-700 dark:bg-orange-950/50 dark:text-orange-300",
  };

  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        styles[status] ??
        "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
      }`}
    >
      {status}
    </span>
  );
}

function DetailItem({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="min-w-0">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
        {label}
      </p>
      <p className="mt-1 break-words text-sm font-semibold text-slate-900 dark:text-white">
        {value || "—"}
      </p>
    </div>
  );
}

export default function SellerProductDetailsPage() {
  const params = useParams<{ id: string }>();
  const productId = params.id;

  const [product, setProduct] = useState<SellerProduct | null>(null);
  const [submission, setSubmission] =
    useState<SellerProductSubmission | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProduct = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const result = await sellerProductsApi.getById(productId);

      setProduct(result.product);
      setSubmission(result.submission);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load product details.",
      );
    } finally {
      setLoading(false);
    }
  }, [productId]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <div className="flex min-h-72 items-center justify-center text-slate-500">
        <Loader2 size={20} className="mr-2 animate-spin" />
        Loading product details...
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-3xl rounded-2xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/30">
        <div className="flex items-center gap-2 font-semibold text-red-700 dark:text-red-300">
          <AlertCircle size={19} />
          Product could not be loaded
        </div>
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">
          {error || "Product not found."}
        </p>
        <button
          type="button"
          onClick={() => void loadProduct()}
          className="mt-4 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Try again
        </button>
      </div>
    );
  }

  const currency = product.currency || "SAR";
  const reviewStatus = submission?.status || "NOT SUBMITTED";

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <Link
            href="/seller-panel/products"
            aria-label="Back to products"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
          >
            <ArrowLeft size={18} />
          </Link>

          <div className="min-w-0">
            <h1 className="truncate text-2xl font-bold text-slate-900 dark:text-white">
              Product Details
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              View your product information and review status
            </p>
          </div>
        </div>

        <Link
          href={`/seller-panel/products/${encodeURIComponent(product._id)}/edit`}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
        >
          <Edit3 size={17} />
          Edit Product
        </Link>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
          <div className="flex min-w-0 items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950/50 dark:text-violet-300">
              <Package size={27} />
            </div>

            <div className="min-w-0">
              <h2 className="break-words text-xl font-bold text-slate-900 dark:text-white">
                {product.name}
              </h2>
              <p className="mt-1 break-all text-sm text-slate-500 dark:text-slate-400">
                SKU: {product.sku || "Not assigned"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <StatusBadge status={product.status} />
                <StatusBadge status={reviewStatus} />
              </div>
            </div>
          </div>

          <div className="sm:text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Selling price
            </p>
            <p className="mt-1 text-3xl font-bold text-slate-900 dark:text-white">
              {currency}{" "}
              {Number(product.price || 0).toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </p>
          </div>
        </div>
      </section>

      {submission?.status === "REJECTED" && (
        <section className="rounded-2xl border border-red-200 bg-red-50 p-5 dark:border-red-900/60 dark:bg-red-950/20">
          <h2 className="font-semibold text-red-800 dark:text-red-300">
            Product requires changes
          </h2>
          <p className="mt-2 text-sm text-red-700 dark:text-red-400">
            {submission.rejectionReason ||
              "The admin rejected this product. Please review and update it."}
          </p>
          <Link
            href={`/seller-panel/products/${encodeURIComponent(product._id)}/edit`}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            <Edit3 size={16} />
            Fix and resubmit
          </Link>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <div className="flex items-center gap-2">
            <Tag size={19} className="text-violet-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Product information
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-6">
            <DetailItem label="Product type" value={product.type || "SIMPLE"} />
            <DetailItem label="Category" value={getCategoryName(product.categoryId)} />
            <DetailItem label="SKU" value={product.sku || "Not assigned"} />
            <DetailItem label="Barcode" value={product.barcode || "Not assigned"} />
            <DetailItem label="Currency" value={currency} />
            <DetailItem
              label="Shipping required"
              value={product.requiresShipping ? "Yes" : "No"}
            />
          </div>

          <div className="border-t border-slate-100 pt-5 dark:border-slate-800">
            <DetailItem
              label="Short description"
              value={product.shortDescription || "No short description"}
            />
          </div>

          <div>
            <DetailItem
              label="Description"
              value={product.description || "No description"}
            />
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <div className="flex items-center gap-2">
            <Warehouse size={19} className="text-violet-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Inventory and pricing
            </h2>
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-6">
            <DetailItem
              label="Current price"
              value={`${currency} ${Number(product.price || 0).toLocaleString()}`}
            />
            <DetailItem
              label="Compare at price"
              value={
                product.compareAtPrice != null
                  ? `${currency} ${Number(product.compareAtPrice).toLocaleString()}`
                  : "Not set"
              }
            />
            <DetailItem
              label="Track inventory"
              value={product.trackInventory ? "Enabled" : "Disabled"}
            />
            <DetailItem
              label="Stock quantity"
              value={
                product.trackInventory
                  ? String(product.stockQuantity ?? 0)
                  : "Not tracked"
              }
            />
          </div>
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <div className="flex items-center gap-2">
            <ClipboardCheck size={19} className="text-violet-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Admin review
            </h2>
          </div>

          <div className="flex items-center justify-between gap-3">
            <span className="text-sm text-slate-500 dark:text-slate-400">
              Submission status
            </span>
            <StatusBadge status={reviewStatus} />
          </div>

          <DetailItem
            label="Submitted at"
            value={formatDate(submission?.submittedAt)}
          />

          <DetailItem
            label="Reviewed at"
            value={formatDate(submission?.reviewedAt)}
          />

          {submission?.rejectionReason && (
            <div className="rounded-xl bg-red-50 p-4 dark:bg-red-950/30">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-700 dark:text-red-300">
                Admin feedback
              </p>
              <p className="mt-2 text-sm text-red-700 dark:text-red-300">
                {submission.rejectionReason}
              </p>
            </div>
          )}
        </section>

        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950 sm:p-7">
          <div className="flex items-center gap-2">
            <CalendarDays size={19} className="text-violet-600" />
            <h2 className="font-semibold text-slate-900 dark:text-white">
              Record information
            </h2>
          </div>

          <DetailItem
            label="Created"
            value={formatDate(product.createdAt)}
          />

          <DetailItem
            label="Last updated"
            value={formatDate(product.updatedAt)}
          />

          <DetailItem
            label="Product ID"
            value={product._id}
          />
        </section>
      </div>
    </main>
  );
}
