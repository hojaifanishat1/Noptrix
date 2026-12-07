"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Truck,
  Heart,
  UserRound,
  MapPin,
  Ticket,
  Gift,
  Bell,
  Headset,
  ShieldCheck,
  Users,
  Star,
} from "lucide-react";

const navigationGroups = [
  {
    title: "OVERVIEW",
    items: [
      { label: "Dashboard", href: "/account", icon: LayoutDashboard },
      { label: "My Orders", href: "/account/orders", icon: Package },
      { label: "Track Order", href: "/account/track-order", icon: Truck },
      { label: "Wishlist", href: "/account/wishlist", icon: Heart },
    ],
  },
  {
    title: "MY ACCOUNT",
    items: [
      { label: "My Profile", href: "/account/profile", icon: UserRound },
      { label: "Saved Addresses", href: "/account/addresses", icon: MapPin },
      { label: "Coupons & Offers", href: "/account/coupons", icon: Ticket },
      { label: "Rewards", href: "/account/rewards", icon: Gift },
      { label: "Referrals", href: "/account/referrals", icon: Users },
      { label: "My Reviews", href: "/account/reviews", icon: Star },
    ],
  },
  {
    title: "PREFERENCES & HELP",
    items: [
      { label: "Notifications", href: "/account/notifications", icon: Bell },
      { label: "Security", href: "/account/security", icon: ShieldCheck },
      { label: "Customer Support", href: "/account/support", icon: Headset },
    ],
  },
];

export default function AccountNavigation() {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/account") return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <nav aria-label="Account navigation" className="w-full">
      <div className="hidden lg:block rounded-2xl border border-border bg-background p-3">
        <div className="px-3 py-4">
          <p className="text-xs font-semibold tracking-[0.16em] text-muted-foreground">
            CUSTOMER SPACE
          </p>
          <h2 className="mt-1 text-xl font-bold text-foreground">
            My Account
          </h2>
        </div>

        <div className="space-y-5">
          {navigationGroups.map((group) => (
            <section key={group.title}>
              <h3 className="px-3 pb-2 text-[10px] font-bold tracking-[0.16em] text-muted-foreground">
                {group.title}
              </h3>

              <div className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                        active
                          ? "bg-primary text-primary-foreground"
                          : "text-foreground hover:bg-muted"
                      }`}
                    >
                      <Icon size={18} strokeWidth={1.8} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      </div>

      <div className="lg:hidden">
        <div className="mb-2 px-1">
          <p className="text-sm font-semibold text-foreground">
            My Account
          </p>
          <p className="text-xs text-muted-foreground">
            Manage your NOPTRIX account
          </p>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {navigationGroups.flatMap((group) =>
            group.items.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-background text-foreground hover:bg-muted"
                  }`}
                >
                  <Icon size={15} />
                  {item.label}
                </Link>
              );
            }),
          )}
        </div>
      </div>
    </nav>
  );
}
