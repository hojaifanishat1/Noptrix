"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  Grid2X2,
  Tags,
  ShoppingCart,
  UserRound,
} from "lucide-react";

const navigationItems = [
  { label: "Home", href: "/", icon: House },
  { label: "Category", href: "/categories", icon: Grid2X2 },
  { label: "Deals", href: "/deals", icon: Tags },
  { label: "Cart", href: "/cart", icon: ShoppingCart },
  { label: "Account", href: "/account", icon: UserRound },
];

export default function BottomNavigation() {
  const pathname = usePathname();

  return (
    <>
      <nav className="customer-bottom-nav" aria-label="Customer navigation">
        {navigationItems.map(({ label, href, icon: Icon }) => {
          const active =
            href === "/"
              ? pathname === "/"
              : pathname === href || pathname.startsWith(`${href}/`);

          return (
            <Link
              key={label}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`customer-bottom-nav-item ${active ? "active" : ""}`}
            >
              <span className="customer-bottom-nav-icon">
                <Icon size={21} strokeWidth={active ? 2.5 : 1.8} />
              </span>
              <span className="customer-bottom-nav-label">{label}</span>
            </Link>
          );
        })}
      </nav>

      <style jsx global>{`
        .customer-bottom-nav {
          position: fixed;
          z-index: 200;
          left: 50%;
          bottom: max(12px, env(safe-area-inset-bottom));
          transform: translateX(-50%);
          width: min(520px, calc(100% - 24px));
          min-height: 68px;
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          align-items: center;
          padding: 7px 8px;
          border: 1px solid var(--border, #e5e7eb);
          border-radius: 22px;
          background: var(--background, #fff);
          box-shadow: 0 8px 35px rgba(15, 23, 42, 0.14);
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .customer-bottom-nav-item {
          min-width: 0;
          min-height: 52px;
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          gap: 4px;
          border-radius: 15px;
          color: var(--muted-foreground, #64748b);
          text-decoration: none;
          transition: color 180ms ease, background 180ms ease,
            transform 180ms ease;
          -webkit-tap-highlight-color: transparent;
        }

        .customer-bottom-nav-item:active {
          transform: scale(0.92);
        }

        .customer-bottom-nav-item.active {
          color: var(--primary, #2563eb);
          background: color-mix(
            in srgb,
            var(--primary, #2563eb) 10%,
            transparent
          );
        }

        .customer-bottom-nav-icon {
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .customer-bottom-nav-label {
          font-size: 10px;
          line-height: 1;
          font-weight: 650;
          white-space: nowrap;
        }

        @media (min-width: 768px) {
          .customer-bottom-nav {
            width: min(560px, calc(100% - 40px));
            bottom: 20px;
          }

          .customer-bottom-nav-label {
            font-size: 11px;
          }
        }

        @media (prefers-reduced-motion: reduce) {
          .customer-bottom-nav-item {
            transition: none;
          }
        }
      `}</style>
    </>
  );
}
