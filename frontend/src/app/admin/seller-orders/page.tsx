"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search, ShoppingCart } from "lucide-react";
import { sellersApi, type Seller } from "@/services/api/sellers.api";
import {
  sellerManagementAdminApi,
  type SellerOrderAdmin,
} from "@/services/api/seller-management-admin.api";
import type { PaginationMeta } from "@/types/api";

const EMPTY: PaginationMeta = {
  page: 1, limit: 20, total: 0, totalPages: 0,
  hasNextPage: false, hasPreviousPage: false,
};

function sellerName(value: SellerOrderAdmin["items"][number]["sellerId"]) {
  if (!value) return "—";
  if (typeof value === "string") return value;
  return value.businessName || value.sellerCode || "—";
}

export default function AdminSellerOrdersPage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [items, setItems] = useState<SellerOrderAdmin[]>([]);
  const [pagination, setPagination] = useState(EMPTY);
  const [sellerId, setSellerId] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSellers = useCallback(async () => {
    try {
      const result = await sellersApi.list({ page: 1, limit: 100 });
      setSellers(result.sellers ?? []);
    } catch {
      setSellers([]);
    }
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await sellerManagementAdminApi.orders({
        page, limit: 20,
        ...(sellerId ? { sellerId } : {}),
        ...(status ? { status } : {}),
        ...(paymentStatus ? { paymentStatus } : {}),
        ...(search.trim() ? { search: search.trim() } : {}),
      });
      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load seller orders.");
    } finally {
      setLoading(false);
    }
  }, [page, sellerId, status, paymentStatus, search]);

  useEffect(() => { void loadSellers(); }, [loadSellers]);
  useEffect(() => { void load(); }, [load]);

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold">
            <ShoppingCart className="h-6 w-6" /> Seller Orders
          </h1>
          <p className="text-sm text-muted-foreground">
            Marketplace orders and seller-level order activity.
          </p>
        </div>
        <button onClick={() => void load()} disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </header>

      <section className="grid gap-3 rounded-xl border p-4 sm:grid-cols-2 lg:grid-cols-4">
        <label className="text-sm">
          Seller
          <select value={sellerId} onChange={e => { setSellerId(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All sellers</option>
            {sellers.map(s => <option key={s._id} value={s._id}>{s.businessName} · {s.sellerCode}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Order status
          <select value={status} onChange={e => { setStatus(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All statuses</option>
            {["PENDING","CONFIRMED","PROCESSING","READY_TO_SHIP","SHIPPED","DELIVERED","CANCELLED","RETURN_REQUESTED","RETURNED"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Payment
          <select value={paymentStatus} onChange={e => { setPaymentStatus(e.target.value); setPage(1); }}
            className="mt-1 w-full rounded-lg border bg-background p-2">
            <option value="">All payment statuses</option>
            {["PENDING","AUTHORIZED","PAID","PARTIALLY_REFUNDED","REFUNDED","FAILED"].map(x => <option key={x}>{x}</option>)}
          </select>
        </label>
        <label className="text-sm">
          Search
          <span className="relative mt-1 block">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input value={search} onChange={e => { setSearch(e.target.value); setPage(1); }}
              placeholder="Order, customer, phone..." className="w-full rounded-lg border bg-background py-2 pl-9 pr-3" />
          </span>
        </label>
      </section>

      <div className="flex flex-wrap gap-4 text-sm text-muted-foreground">
        <span>Total orders: <strong className="text-foreground">{pagination.total}</strong></span>
        <span>Page {pagination.page} / {Math.max(1, pagination.totalPages)}</span>
      </div>

      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}

      <section className="overflow-hidden rounded-xl border">
        {loading ? <p className="p-10 text-center">Loading seller orders...</p>
        : items.length === 0 ? <p className="p-10 text-center text-muted-foreground">No seller orders found.</p>
        : <div className="overflow-x-auto">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-muted/50">
              <tr>
                <th className="p-3">Order</th><th className="p-3">Customer</th>
                <th className="p-3">Seller / Products</th><th className="p-3">Order status</th>
                <th className="p-3">Payment</th><th className="p-3">Total</th><th className="p-3">Date</th>
              </tr>
            </thead>
            <tbody>
              {items.map(order => (
                <tr key={order._id} className="border-t align-top">
                  <td className="p-3 font-semibold">{order.orderNumber}</td>
                  <td className="p-3">{order.shippingAddress?.fullName || "—"}<div className="text-xs text-muted-foreground">{order.shippingAddress?.phone}</div></td>
                  <td className="max-w-sm p-3">
                    {order.items.map((item, i) => (
                      <div key={item._id || i} className="mb-1">
                        <div className="font-medium">{item.productName} × {item.quantity}</div>
                        <div className="text-xs text-muted-foreground">{sellerName(item.sellerId)}</div>
                      </div>
                    ))}
                  </td>
                  <td className="p-3">{order.status}</td>
                  <td className="p-3">{order.paymentStatus}</td>
                  <td className="p-3">{order.totals?.totalAmount ?? "—"} {order.totals?.currency ?? ""}</td>
                  <td className="p-3">{new Date(order.createdAt).toLocaleDateString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>}
      </section>

      <footer className="flex items-center justify-between">
        <button disabled={!pagination.hasPreviousPage || loading} onClick={() => setPage(p => Math.max(1,p-1))}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Previous</button>
        <span className="text-sm text-muted-foreground">{pagination.total} orders</span>
        <button disabled={!pagination.hasNextPage || loading} onClick={() => setPage(p => p+1)}
          className="rounded-lg border px-4 py-2 text-sm disabled:opacity-40">Next</button>
      </footer>
    </main>
  );
}
