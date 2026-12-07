"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Truck,
  Heart,
  UserRound,
  MapPin,
  Ticket,
  Gift,
  Users,
  Star,
  Bell,
  Headset,
  ShieldCheck,
  LogOut,
  ChevronRight,
} from "lucide-react";

import { logout } from "@/features/auth/auth-actions";

const sections = [
  {
    title: "SHOPPING",
    items: [
      { label: "My Orders", description: "View your order history", href: "/account/orders", icon: Package },
      { label: "Track Order", description: "Track your delivery", href: "/account/track-order", icon: Truck },
      { label: "Wishlist", description: "Your saved products", href: "/account/wishlist", icon: Heart },
    ],
  },
  {
    title: "PERSONAL INFORMATION",
    items: [
      { label: "My Profile", description: "Your personal information", href: "/account/profile", icon: UserRound },
      { label: "Saved Addresses", description: "Manage delivery addresses", href: "/account/addresses", icon: MapPin },
    ],
  },
  {
    title: "BENEFITS",
    items: [
      { label: "Coupons & Offers", description: "Available discounts", href: "/account/coupons", icon: Ticket },
      { label: "Rewards", description: "Your rewards and points", href: "/account/rewards", icon: Gift },
      { label: "Referrals", description: "Invite friends", href: "/account/referrals", icon: Users },
      { label: "My Reviews", description: "Your product reviews", href: "/account/reviews", icon: Star },
    ],
  },
  {
    title: "PREFERENCES & SUPPORT",
    items: [
      { label: "Notifications", description: "Your account notifications", href: "/account/notifications", icon: Bell },
      { label: "Security", description: "Account security settings", href: "/account/security", icon: ShieldCheck },
      { label: "Customer Support", description: "Get help from NOPTRIX", href: "/account/support", icon: Headset },
    ],
  },
];

export default function AccountPage() {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    if (loggingOut) return;

    setLoggingOut(true);
    setLogoutError("");

    try {
      await logout();
      router.replace("/customer/login");
    } catch {
      setLogoutError("Unable to complete logout. Please try again.");
      setLoggingOut(false);
    }
  };

  return (
    <main>
      <header className="mb-8">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <LayoutDashboard size={23} />
          </div>

          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
              My Account
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage your NOPTRIX account
            </p>
          </div>
        </div>
      </header>

      <div className="overflow-hidden rounded-2xl border border-border bg-background">
        {sections.map((section, sectionIndex) => (
          <section key={section.title}>
            <div className="bg-muted/40 px-5 py-3">
              <h2 className="text-[11px] font-bold tracking-[0.14em] text-muted-foreground">
                {section.title}
              </h2>
            </div>

            <div className="divide-y divide-border">
              {section.items.map((item) => {
                const Icon = item.icon;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className="group flex min-h-[76px] items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted text-foreground transition-colors group-hover:bg-primary group-hover:text-primary-foreground">
                      <Icon size={19} strokeWidth={1.8} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold text-foreground">
                        {item.label}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {item.description}
                      </p>
                    </div>

                    <ChevronRight
                      size={18}
                      className="shrink-0 text-muted-foreground transition-transform group-hover:translate-x-1"
                    />
                  </Link>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-border bg-background">
        <button
          type="button"
          onClick={handleLogout}
          disabled={loggingOut}
          className="flex min-h-[64px] w-full items-center gap-4 px-5 py-3 text-left transition-colors hover:bg-muted/50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-500/10 text-red-600">
            <LogOut size={19} />
          </div>

          <span className="flex-1 text-sm font-semibold text-red-600">
            {loggingOut ? "Logging out..." : "Logout"}
          </span>

          <ChevronRight size={18} className="text-muted-foreground" />
        </button>

        {logoutError && (
          <p role="alert" className="border-t border-border px-5 py-3 text-sm text-red-600">
            {logoutError}
          </p>
        )}
      </div>
    </main>
  );
}
