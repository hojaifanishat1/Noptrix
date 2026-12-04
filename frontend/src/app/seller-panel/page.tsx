"use client";

import {
  ArrowUpRight,
  BadgeCheck,
  Building2,
  Mail,
  Package,
  ShieldCheck,
  Store,
} from "lucide-react";

import { useSellerAuthStore } from "@/stores/seller-auth.store";

export default function SellerDashboardPage() {
  const seller = useSellerAuthStore((state) => state.seller);

  if (!seller) return null;

  return (
    <div className="space-y-8">
      <section className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-300">
            Seller overview
          </p>
          <h1 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
            Welcome, {seller.businessName}
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-400">
            Your business workspace is ready. Manage your seller account and
            keep track of your store from one place.
          </p>
        </div>

        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-xs font-semibold text-emerald-300">
          <BadgeCheck className="h-4 w-4" />
          Account {seller.status.toLowerCase()}
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Seller code</span>
            <span className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
              <Store className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 break-all text-2xl font-bold tracking-tight text-white">
            {seller.sellerCode}
          </p>
          <p className="mt-1 text-xs text-slate-500">Your unique seller identifier</p>
        </article>

        <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Business type</span>
            <span className="rounded-xl bg-sky-400/10 p-2.5 text-sky-300">
              <Building2 className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight text-white">
            {seller.type === "BUSINESS" ? "Business" : "Individual"}
          </p>
          <p className="mt-1 text-xs text-slate-500">Registered seller account type</p>
        </article>

        <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-5 sm:col-span-2 xl:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium text-slate-400">Account security</span>
            <span className="rounded-xl bg-emerald-400/10 p-2.5 text-emerald-300">
              <ShieldCheck className="h-5 w-5" />
            </span>
          </div>
          <p className="mt-4 text-2xl font-bold tracking-tight text-white">
            Verified session
          </p>
          <p className="mt-1 text-xs text-slate-500">Protected seller workspace</p>
        </article>
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.4fr_0.8fr]">
        <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-violet-400/10 p-2.5 text-violet-300">
              <Package className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-white">Your store workspace</h2>
              <p className="mt-1 text-xs text-slate-500">
                Seller tools will appear here as each module is connected.
              </p>
            </div>
          </div>

          <div className="mt-6 rounded-xl border border-dashed border-white/10 bg-slate-900/50 p-5">
            <p className="text-sm font-semibold text-slate-200">
              Store management setup
            </p>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Product management, order processing, inventory and payout
              screens are being added in stages. No sample sales or order
              figures are displayed here.
            </p>
          </div>
        </article>

        <article className="rounded-2xl border border-white/10 bg-white/[0.035] p-6">
          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-sky-400/10 p-2.5 text-sky-300">
              <Mail className="h-5 w-5" />
            </span>
            <div>
              <h2 className="font-semibold text-white">Seller information</h2>
              <p className="mt-1 text-xs text-slate-500">Your registered account details</p>
            </div>
          </div>

          <dl className="mt-6 space-y-4">
            <div>
              <dt className="text-xs text-slate-500">Business name</dt>
              <dd className="mt-1 break-words text-sm font-medium text-slate-200">
                {seller.businessName}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Email address</dt>
              <dd className="mt-1 break-all text-sm font-medium text-slate-200">
                {seller.email}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="mt-1 text-sm font-medium text-slate-200">
                {seller.phone || "Not provided"}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Account status</dt>
              <dd className="mt-1 text-sm font-semibold text-emerald-300">
                {seller.status}
              </dd>
            </div>
          </dl>
        </article>
      </section>

      <p className="flex items-center gap-2 text-xs text-slate-500">
        <ArrowUpRight className="h-3.5 w-3.5" />
        Seller data shown here comes from your authenticated account profile.
      </p>
    </div>
  );
}
