"use client";

import { useCallback, useEffect, useState } from "react";
import { BarChart3, RefreshCw, Star, ShoppingBag, Package, Wallet } from "lucide-react";
import { sellersApi, type Seller } from "@/services/api/sellers.api";
import {
  sellerManagementAdminApi,
  type SellerPerformance,
} from "@/services/api/seller-management-admin.api";
import {
  AnimatedBarGraph,
  AnimatedDonutChart,
} from "@/components/admin/analytics/AnalyticsCharts";

export default function AdminSellerPerformancePage() {
  const [sellers, setSellers] = useState<Seller[]>([]);
  const [sellerId, setSellerId] = useState("");
  const [data, setData] = useState<SellerPerformance | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    sellersApi.list({ page: 1, limit: 100 })
      .then(result => setSellers(result.sellers ?? []))
      .catch(err => setError(err instanceof Error ? err.message : "Could not load sellers."));
  }, []);

  const load = useCallback(async () => {
    if (!sellerId) { setData(null); return; }
    setLoading(true);
    setError("");
    try {
      setData(await sellerManagementAdminApi.performance(sellerId));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load performance.");
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => { void load(); }, [load]);

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-bold"><BarChart3 className="h-6 w-6" /> Seller Performance</h1>
          <p className="text-sm text-muted-foreground">Sales, orders, products, reviews and payout statistics.</p>
        </div>
        <button onClick={() => void load()} disabled={loading || !sellerId}
          className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm">
          <RefreshCw className="h-4 w-4" /> Refresh
        </button>
      </header>

      <section className="max-w-xl rounded-xl border p-4">
        <label className="text-sm font-medium">Select seller</label>
        <select value={sellerId} onChange={e => setSellerId(e.target.value)}
          className="mt-2 w-full rounded-lg border bg-background p-2">
          <option value="">Choose a seller...</option>
          {sellers.map(s => <option key={s._id} value={s._id}>{s.businessName} · {s.sellerCode}</option>)}
        </select>
      </section>

      {error && <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700">{error}</p>}
      {loading && <p className="p-8 text-center">Loading performance...</p>}

      {data && !loading && <>
        <section className="rounded-xl border p-4">
          <h2 className="text-lg font-semibold">{data.seller.businessName}</h2>
          <p className="text-sm text-muted-foreground">{data.seller.sellerCode} · {data.seller.email}</p>
          <div className="mt-2 flex flex-wrap gap-2 text-xs">
            <span className="rounded-full bg-muted px-3 py-1">{data.seller.status}</span>
            <span className="rounded-full bg-muted px-3 py-1">Onboarding: {data.seller.onboardingStatus}</span>
            <span className="rounded-full bg-muted px-3 py-1">Commission: {data.seller.commissionRate ?? 0}%</span>
          </div>
        </section>

        <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <Metric icon={<ShoppingBag />} label="Orders" value={data.summary.totalOrders.toLocaleString()} />
          <Metric icon={<Package />} label="Units sold" value={data.summary.totalUnits.toLocaleString()} />
          <Metric icon={<Wallet />} label="Paid gross item value" value={data.summary.paidGrossAmount.toLocaleString(undefined,{maximumFractionDigits:2})} />
          <Metric icon={<Star />} label="Approved average rating" value={`${data.summary.averageApprovedRating.toFixed(2)} / 5`} />
        </section>


        {/* NOPTRIX_SELLER_PERFORMANCE_CHARTS */}
        <section className="grid gap-4 lg:grid-cols-2">
          <AnimatedDonutChart
            title="Product Status"
            data={data.productStats.map(item => ({
              label: String(item._id),
              value: item.count,
            }))}
          />
          <AnimatedDonutChart
            title="Review Status"
            data={data.reviewStats.map(item => ({
              label: String(item._id),
              value: item.count,
            }))}
          />
          <AnimatedBarGraph
            title="Orders by Status"
            description="Order counts grouped by order status"
            data={data.orderStats.map(item => ({
              label: String(item._id.status),
              value: item.orderIds.length,
            }))}
          />
          <AnimatedBarGraph
            title="Payout Records"
            data={data.payoutStats.map(item => ({
              label: String(item._id),
              value: item.count,
            }))}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <AnimatedDonutChart
            title="Product Status Distribution"
            data={data.productStats.map(item => ({
              label: String(item._id),
              value: Number(item.count),
            }))}
          />
          <AnimatedDonutChart
            title="Review Status Distribution"
            data={data.reviewStats.map(item => ({
              label: String(item._id),
              value: Number(item.count),
            }))}
          />
          <AnimatedBarGraph
            title="Orders by Status and Payment"
            description="Order counts; amounts are not combined across currencies"
            data={data.orderStats.map(item => ({
              label: `${item._id.status} / ${item._id.paymentStatus}`,
              value: item.orderIds.length,
            }))}
          />
          <AnimatedBarGraph
            title="Payout Records by Status"
            description="Payout record counts"
            data={data.payoutStats.map(item => ({
              label: String(item._id),
              value: Number(item.count),
            }))}
          />
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <Stats title="Product status" rows={data.productStats.map(x => [x._id, x.count])} />
          <Stats title="Review status" rows={data.reviewStats.map(x => [x._id, `${x.count} · avg ${Number(x.averageRating || 0).toFixed(2)}`])} />
          <Stats title="Order & payment breakdown" rows={data.orderStats.map(x => [`${x._id.status} / ${x._id.paymentStatus} (${x._id.currency})`, `${x.orderIds.length} orders · ${x.units} units · ${x.grossAmount.toFixed(2)}`])} />
          <Stats title="Payout breakdown" rows={data.payoutStats.map(x => [x._id, `${x.count} payouts · net ${x.netAmount.toFixed(2)}`])} />
        </section>
      </>}

      {!sellerId && <p className="rounded-xl border border-dashed p-10 text-center text-muted-foreground">Select a seller to view performance.</p>}
    </main>
  );
}

function Metric({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return <div className="rounded-xl border p-4">
    <div className="flex items-center justify-between text-muted-foreground">{label}<span className="h-5 w-5">{icon}</span></div>
    <p className="mt-3 text-2xl font-bold">{value}</p>
  </div>;
}

function Stats({ title, rows }: { title: string; rows: Array<[string, string | number]> }) {
  return <section className="rounded-xl border p-4">
    <h2 className="mb-3 font-semibold">{title}</h2>
    {rows.length === 0 ? <p className="text-sm text-muted-foreground">No data yet.</p> :
      <div className="divide-y">{rows.map(([name,value],i) =>
        <div key={`${name}-${i}`} className="flex items-center justify-between gap-3 py-2 text-sm">
          <span>{name}</span><strong className="text-right">{value}</strong>
        </div>)}</div>}
  </section>;
}
