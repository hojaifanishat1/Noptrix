"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, ShieldCheck, Search } from "lucide-react";

import {
  sellersApi,
  type Seller,
  type SellerPagination,
} from "@/services/api/sellers.api";

const EMPTY: SellerPagination = {
  page: 1,
  limit: 20,
  total: 0,
  totalPages: 1,
  hasNextPage: false,
  hasPreviousPage: false,
};

function errorText(error: unknown): string {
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

export default function AdminSellerSuspensionsPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [pagination, setPagination] = useState(EMPTY);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await sellersApi.list({
        page,
        limit: 20,
        status: "SUSPENDED",
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setSellers(result.sellers ?? []);
      setPagination(result.pagination ?? EMPTY);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [page, search]);

  useEffect(() => {
    void load();
  }, [load]);

  async function reactivate(seller: Seller) {
    if (!window.confirm(`Reactivate ${seller.businessName}?`)) return;

    setBusy(seller._id);
    setError("");

    try {
      await sellersApi.updateStatus(seller._id, "ACTIVE");
      await load();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy("");
    }
  }

  return (
    <main className="space-y-6 p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Seller Suspensions</h1>
          <p className="text-sm text-muted-foreground">
            Review suspended sellers and reactivate eligible accounts.
          </p>
        </div>
        <button
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </header>

      <div className="rounded-xl border bg-card p-4">
        <p className="text-sm text-muted-foreground">Suspended sellers</p>
        <p className="mt-2 text-2xl font-bold">
          {pagination.total.toLocaleString()}
        </p>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <input
          value={search}
          onChange={(event) => {
            setSearch(event.target.value);
            setPage(1);
          }}
          placeholder="Search seller..."
          className="w-full rounded-lg border bg-background py-2 pl-9 pr-3"
        />
      </div>

      {error && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <section className="overflow-hidden rounded-xl border">
        {loading ? (
          <p className="p-8 text-center">Loading...</p>
        ) : sellers.length === 0 ? (
          <p className="p-8 text-center text-muted-foreground">
            No suspended sellers found.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-muted/50">
                <tr>
                  <th className="p-3">Seller</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Suspended at</th>
                  <th className="p-3">Reason</th>
                  <th className="p-3">Action</th>
                </tr>
              </thead>
              <tbody>
                {sellers.map((seller) => (
                  <tr key={seller._id} className="border-t">
                    <td className="p-3 font-medium">
                      {seller.businessName}
                      <div className="text-xs text-muted-foreground">
                        {seller.sellerCode}
                      </div>
                    </td>
                    <td className="p-3">{seller.email}</td>
                    <td className="p-3">
                      {seller.suspendedAt
                        ? new Date(seller.suspendedAt).toLocaleString()
                        : "—"}
                    </td>
                    <td className="max-w-xs p-3">
                      {seller.suspensionReason || "No reason recorded"}
                    </td>
                    <td className="p-3">
                      <button
                        disabled={busy === seller._id}
                        onClick={() => void reactivate(seller)}
                        className="inline-flex items-center gap-2 rounded-md bg-green-600 px-3 py-2 text-white disabled:opacity-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Reactivate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t p-3 text-sm">
          <span>
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
          </span>
          <div className="flex gap-2">
            <button
              disabled={!pagination.hasPreviousPage || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-md border px-3 py-1 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              disabled={!pagination.hasNextPage || loading}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-md border px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}
