"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  CircleHelp,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  Wallet,
  X,
} from "lucide-react";

import { sellerAuthApi } from "@/services/api/seller-auth.api";
import { useSellerAuthStore } from "@/stores/seller-auth.store";

const navigation = [
  { label: "Dashboard", href: "/seller-panel", icon: LayoutDashboard, enabled: true },
  { label: "Products", href: "/seller-panel/products", icon: Package, enabled: true },
  { label: "Orders", href: "/seller-panel/orders", icon: ShoppingBag, enabled: false },
  { label: "Inventory", href: "/seller-panel/inventory", icon: Store, enabled: false },
  { label: "Earnings & Payouts", href: "/seller-panel/earnings", icon: Wallet, enabled: false },
];

const secondaryNavigation = [
  { label: "Notifications", icon: Bell },
  { label: "Settings", icon: Settings },
  { label: "Help & Support", icon: CircleHelp },
];

export default function SellerPanelShell({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const seller = useSellerAuthStore((state) => state.seller);
  const clearSeller = useSellerAuthStore((state) => state.clearSeller);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    if (loggingOut) return;

    setLoggingOut(true);

    try {
      await sellerAuthApi.logout();
    } finally {
      clearSeller();
      router.replace("/seller/login");
    }
  }

  const initials = seller?.businessName?.trim().slice(0, 1).toUpperCase() || "S";

  return (
    <div className="min-h-dvh bg-slate-950 text-slate-100">
      {mobileOpen && (
        <button
          type="button"
          aria-label="Close navigation"
          onClick={() => setMobileOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm md:hidden"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[270px] flex-col border-r border-white/10 bg-[#0d1424] transition-transform duration-200 md:translate-x-0 ${
          mobileOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-[76px] items-center justify-between border-b border-white/10 px-5">
          <Link
            href="/seller-panel"
            onClick={() => setMobileOpen(false)}
            className="flex items-center gap-3"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-400 text-slate-950">
              <Store className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-lg font-black tracking-[0.16em]">NOPTRIX</span>
              <span className="block text-[10px] font-semibold tracking-[0.2em] text-slate-500">
                SELLER WORKSPACE
              </span>
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close menu"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/5 md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 pb-2 pt-6">
          <p className="px-3 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
            Workspace
          </p>
        </div>

        <nav aria-label="Seller navigation" className="flex-1 space-y-1 overflow-y-auto px-3">
          {navigation.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;

            if (!item.enabled) {
              return (
                <div
                  key={item.label}
                  aria-disabled="true"
                  title="This section is not available yet"
                  className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-500 opacity-70"
                >
                  <Icon className="h-[18px] w-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  <span className="rounded-md border border-white/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide">
                    Soon
                  </span>
                </div>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-semibold transition ${
                  active
                    ? "border border-violet-400/20 bg-violet-400/10 text-violet-200"
                    : "text-slate-400 hover:bg-white/[0.04] hover:text-white"
                }`}
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="flex-1">{item.label}</span>
                {active && <ChevronRight className="h-4 w-4" />}
              </Link>
            );
          })}

          <div className="px-3 pb-2 pt-7">
            <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-500">
              Account
            </p>
          </div>

          {secondaryNavigation.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-500 opacity-70"
              >
                <Icon className="h-[18px] w-[18px]" />
                <span className="flex-1">{item.label}</span>
                <span className="text-[9px] uppercase tracking-wide">Soon</span>
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/[0.04] p-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-400/15 text-sm font-bold text-violet-200">
              {initials}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold text-white">
                {seller?.businessName || "Seller"}
              </span>
              <span className="block truncate text-xs text-slate-500">
                {seller?.email || ""}
              </span>
            </span>
            <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-400" />
          </div>
        </div>
      </aside>

      <div className="min-h-dvh md:pl-[270px]">
        <header className="sticky top-0 z-30 flex h-[76px] items-center justify-between border-b border-white/10 bg-slate-950/90 px-4 backdrop-blur-xl sm:px-7">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              aria-label="Open navigation"
              onClick={() => setMobileOpen(true)}
              className="rounded-xl border border-white/10 p-2 text-slate-300 hover:bg-white/5 md:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-white">Seller Workspace</p>
              <p className="hidden text-xs text-slate-500 sm:block">
                Manage your business on NOPTRIX
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <span className="hidden rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 sm:inline-flex">
              <span className="mr-2 mt-1 h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {seller?.status || "Seller"}
            </span>

            <button
              type="button"
              onClick={handleLogout}
              disabled={loggingOut}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-2.5 text-xs font-semibold text-slate-300 transition hover:border-red-400/30 hover:bg-red-400/5 hover:text-red-300 disabled:cursor-wait disabled:opacity-50 sm:px-4 sm:text-sm"
            >
              <LogOut className="h-4 w-4" />
              <span>{loggingOut ? "Signing out..." : "Logout"}</span>
            </button>
          </div>
        </header>

        <main className="min-h-[calc(100dvh-76px)] px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
          <div className="mx-auto w-full max-w-[1440px]">{children}</div>
        </main>
      </div>
    </div>
  );
}
