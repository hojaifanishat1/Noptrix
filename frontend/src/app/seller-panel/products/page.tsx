"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Package,
  PackagePlus,
  Search,
  X,
} from "lucide-react";

import {
  sellerProductsApi,
  type SellerProductRow,
  type SellerProductStatus,
} from "@/services/api/seller-products.api";

const PAGE_SIZE = 20;

const STATUS_OPTIONS: {
  label: string;
  value: SellerProductStatus | "";
}[] = [
  { label: "All products", value: "" },
  { label: "Draft", value: "DRAFT" },
  { label: "Active", value: "ACTIVE" },
  { label: "Inactive", value: "INACTIVE" },
  { label: "Archived", value: "ARCHIVED" },
];

function formatPrice(price: number, currency = "BDT") {
  return new Intl.NumberFormat("en-BD", {
    style: "currency",
    currency,
    maximumFractionDigits: 2,
  }).format(price);
}

function formatDate(value?: string) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

function statusStyle(status: string) {
  switch (status) {
    case "ACTIVE":
    case "APPROVED":
      return "border-emerald-500/20 bg-emerald-500/10 text-emerald-400";
    case "PENDING":
      return "border-amber-500/20 bg-amber-500/10 text-amber-400";
    case "REJECTED":
    case "SUSPENDED":
      return "border-rose-500/20 bg-rose-500/10 text-rose-400";
    case "ARCHIVED":
    case "INACTIVE":
      return "border-slate-500/20 bg-slate-500/10 text-slate-400";
    default:
      return "border-violet-500/20 bg-violet-500/10 text-violet-300";
  }
}

export default function SellerProductsPage() {
  const [rows, setRows] = useState<SellerProductRow[]>([]);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<SellerProductStatus | "">("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await sellerProductsApi.list({
        page,
        limit: PAGE_SIZE,
        search: search || undefined,
        status: status || undefined,
        sortBy: "createdAt",
        sortOrder,
      });

      setRows(result.products);
      setTotal(result.pagination.total);
      setTotalPages(result.pagination.totalPages);
    } catch {
      setError(
        "Products could not be loaded. Please refresh or try again.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, status, sortOrder]);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearch(searchInput.trim());
  }

  function clearFilters() {
    setSearchInput("");
    setSearch("");
    setStatus("");
    setPage(1);
  }

  const hasFilters = Boolean(search || status);

  return (
    <main className="min-h-screen bg-slate-950 px-4 py-6 text-slate-100 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-7xl space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-sm text-slate-400">
              <Link
                href="/seller-panel"
                className="transition-colors hover:text-violet-300"
              >
                Dashboard
              </Link>
              <ChevronRight size={14} />
              <span className="text-slate-200">Products</span>
            </div>

            <h1 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Products
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage your product catalog and review submissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-4 py-3">
              <Package size={18} className="text-violet-400" />
              <div>
                <p className="text-xs text-slate-500">Total products</p>
                <p className="text-lg font-semibold tabular-nums text-white">
                  {total.toLocaleString()}
                </p>
              </div>
            </div>

            <Link
              href="/seller-panel/products/new"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 px-5 py-3 text-sm font-semibold text-white transition hover:bg-violet-700"
            >
              <PackagePlus size={17} />
              Add Product
            </Link>
          </div>
        </div>

        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:p-5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <form
              onSubmit={submitSearch}
              className="flex w-full gap-2 lg:max-w-xl"
            >
              <div className="relative min-w-0 flex-1">
                <Search
                  size={17}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-500"
                />
                <input
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search product name, SKU or barcode..."
                  className="h-11 w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-3 text-sm text-white outline-none transition-colors placeholder:text-slate-500 focus:border-violet-500"
                />
              </div>

              <button
                type="submit"
                className="h-11 rounded-xl bg-violet-600 px-4 text-sm font-medium text-white transition-colors hover:bg-violet-500"
              >
                Search
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={status}
                onChange={(event) => {
                  setStatus(event.target.value as SellerProductStatus | "");
                  setPage(1);
                }}
                className="h-11 min-w-36 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-200 outline-none focus:border-violet-500"
                aria-label="Filter products by status"
              >
                {STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() =>
                  setSortOrder((current) =>
                    current === "desc" ? "asc" : "desc",
                  )
                }
                className="flex h-11 items-center gap-2 rounded-xl border border-slate-700 bg-slate-950 px-3 text-sm text-slate-300 transition-colors hover:border-slate-600 hover:text-white"
              >
                {sortOrder === "desc" ? (
                  <ArrowDown size={15} />
                ) : (
                  <ArrowUp size={15} />
                )}
                Newest
              </button>

              {hasFilters && (
                <button
                  type="button"
                  onClick={clearFilters}
                  className="flex h-11 items-center gap-1 rounded-xl px-3 text-sm text-slate-400 transition-colors hover:text-white"
                >
                  <X size={15} />
                  Clear
                </button>
              )}
            </div>
          </div>
        </section>

        {error && (
          <div
            role="alert"
            className="flex flex-col gap-3 rounded-xl border border-rose-500/20 bg-rose-500/10 p-4 text-sm text-rose-300 sm:flex-row sm:items-center sm:justify-between"
          >
            <span className="flex items-center gap-2">
              <AlertCircle size={17} />
              {error}
            </span>
            <button
              type="button"
              onClick={() => void loadProducts()}
              className="font-medium text-white hover:text-rose-200"
            >
              Try again
            </button>
          </div>
        )}

        <section className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70">
          <div className="flex items-center justify-between border-b border-slate-800 px-4 py-4 sm:px-5">
            <div>
              <h2 className="font-semibold text-white">Product catalog</h2>
              <p className="mt-1 text-xs text-slate-500">
                Your products and their approval status
              </p>
            </div>
            {loading && (
              <Loader2 size={18} className="animate-spin text-violet-400" />
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-950/70 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-4 font-medium">Product</th>
                  <th className="px-5 py-4 font-medium">Price</th>
                  <th className="px-5 py-4 font-medium">Stock</th>
                  <th className="px-5 py-4 font-medium">Product status</th>
                  <th className="px-5 py-4 font-medium">Review status</th>
                  <th className="px-5 py-4 font-medium">Created</th>
                </tr>
              </thead>

              <tbody className="divide-y divide-slate-800/80">
                {loading &&
                  rows.length === 0 &&
                  Array.from({ length: 5 }).map((_, index) => (
                    <tr key={index}>
                      {Array.from({ length: 6 }).map((__, cell) => (
                        <td key={cell} className="px-5 py-5">
                          <div className="h-4 animate-pulse rounded bg-slate-800" />
                        </td>
                      ))}
                    </tr>
                  ))}

                {!loading &&
                  rows.map(({ product, submission }) => (
                    <tr
                      key={product._id}
                      className="transition-colors hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-100">
                          {product.name}
                        </div>
                        <div className="mt-1 text-xs text-slate-500">
                          SKU: {product.sku || "Not assigned"}
                        </div>
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 font-medium text-slate-200">
                        {formatPrice(product.price, product.currency)}
                      </td>

                      <td className="px-5 py-4 text-slate-300">
                        {product.trackInventory === false
                          ? "Not tracked"
                          : (product.stockQuantity ?? 0).toLocaleString()}
                      </td>

                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle(product.status)}`}
                        >
                          {product.status}
                        </span>
                      </td>

                      <td className="px-5 py-4">
                        {submission ? (
                          <div className="space-y-1">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-medium ${statusStyle(submission.status)}`}
                            >
                              {submission.status}
                            </span>
                            {submission.status === "REJECTED" &&
                              submission.rejectionReason && (
                                <p
                                  className="max-w-48 truncate text-xs text-rose-300"
                                  title={submission.rejectionReason}
                                >
                                  {submission.rejectionReason}
                                </p>
                              )}
                          </div>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </td>

                      <td className="whitespace-nowrap px-5 py-4 text-slate-400">
                        {formatDate(product.createdAt)}
                      </td>
                    </tr>
                  ))}

                {!loading && !error && rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-16 text-center">
                      <Package
                        size={30}
                        className="mx-auto mb-3 text-slate-600"
                      />
                      <p className="font-medium text-slate-300">
                        No products found
                      </p>
                      <p className="mt-1 text-sm text-slate-500">
                        {hasFilters
                          ? "Try changing your search or filters."
                          : "Your submitted products will appear here."}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex flex-col gap-3 border-t border-slate-800 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
            <p className="text-xs text-slate-500">
              Showing {rows.length ? (page - 1) * PAGE_SIZE + 1 : 0}
              {"–"}
              {(page - 1) * PAGE_SIZE + rows.length} of {total} products
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1 || loading}
                onClick={() => setPage((current) => Math.max(1, current - 1))}
                className="flex h-9 items-center gap-1 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft size={16} />
                Previous
              </button>

              <span className="min-w-20 text-center text-xs text-slate-400">
                Page {page} of {Math.max(totalPages, 1)}
              </span>

              <button
                type="button"
                disabled={page >= totalPages || loading}
                onClick={() => setPage((current) => current + 1)}
                className="flex h-9 items-center gap-1 rounded-lg border border-slate-700 px-3 text-sm text-slate-300 transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
