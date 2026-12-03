"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Menu,
  Search,
  X,
  Zap,
} from "lucide-react";

import PlatformLogo from "@/components/branding/PlatformLogo";
import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_NAVIGATION_SECTIONS,
} from "@/components/navigation/admin-navigation";
import {
  filterAdminNavigation,
  findVisibleNavigationItem,
} from "@/lib/permissions/navigation";
import { useAuthStore } from "@/stores/auth.store";

import AdminAccountMenu from "./AdminAccountMenu";
import AdminSidebarThemeSettings from "./AdminSidebarThemeSettings";
import AdminNotificationBell from "./AdminNotificationBell";

interface AdminHeaderProps {
  readonly sidebarCollapsed: boolean;
  readonly isMobile: boolean;
  readonly mobileMenuOpen: boolean;
  readonly onToggleSidebar: () => void;
  readonly onCloseMobileMenu: () => void;
}

export default function AdminHeader({
  sidebarCollapsed,
  isMobile,
  mobileMenuOpen,
  onToggleSidebar,
  onCloseMobileMenu,
}: AdminHeaderProps) {
  const router = useRouter();
  const pathname = usePathname();
  const user = useAuthStore((state) => state.user);

  const visibleNavigationItems = useMemo(
    () =>
      filterAdminNavigation(user, ADMIN_NAVIGATION_SECTIONS).flatMap(
        (section) => section.items,
      ),
    [user],
  );
  const searchItem = visibleNavigationItems.find(
    (item) => item.id === "global-search",
  );
  const quickActionsItem = visibleNavigationItems.find(
    (item) => item.id === "quick-actions",
  );
  const currentItem = findVisibleNavigationItem(
    user,
    ADMIN_NAVIGATION_SECTIONS,
    pathname,
  );
  const isOwnerPanel = pathname.startsWith("/owner");

  useEffect(() => {
    if (!searchItem) {
      return;
    }

    const handleShortcut = (event: KeyboardEvent) => {
      if (
        (event.ctrlKey || event.metaKey) &&
        event.key.toLowerCase() === "k"
      ) {
        event.preventDefault();
        router.push(searchItem.href);
      }
    };

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [router, searchItem]);

  return (
    <header className="admin-shell__header sticky top-0 z-[60] flex h-16 shrink-0 items-center gap-2 border-b border-border bg-card/95 px-3 shadow-sm backdrop-blur sm:gap-3 sm:px-4 lg:px-6">
      <div className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={
            isMobile
              ? mobileMenuOpen
                ? "Close navigation"
                : "Open navigation"
              : sidebarCollapsed
                ? "Expand navigation"
                : "Collapse navigation"
          }
          aria-controls="admin-navigation"
          aria-expanded={isMobile ? mobileMenuOpen : !sidebarCollapsed}
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 motion-reduce:transition-none"
        >
          {isMobile ? (
            mobileMenuOpen ? (
              <X aria-hidden="true" className="h-5 w-5" />
            ) : (
              <Menu aria-hidden="true" className="h-5 w-5" />
            )
          ) : sidebarCollapsed ? (
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          ) : (
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          )}
        </button>

        <Link
          href={isOwnerPanel ? "/owner" : ADMIN_DASHBOARD_PATH}
          onClick={onCloseMobileMenu}
          aria-label="NOPTRIX workspace home"
          className="flex min-w-0 items-center gap-2 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:gap-2.5"
        >
          <PlatformLogo
            className="h-8 w-8"
            fallbackClassName="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-sm font-bold text-primary-foreground"
          />
          <span className="hidden min-w-0 sm:block">
            <span className="block text-sm font-bold tracking-tight text-foreground">
              NOPTRIX
            </span>
            <span className="block truncate text-[10px] font-medium text-muted-foreground">
              {currentItem?.label ?? (isOwnerPanel ? "Owner workspace" : "Admin workspace")}
            </span>
          </span>
        </Link>
      </div>

      <div className="flex min-w-0 flex-1 justify-center px-1 sm:px-3">
        {searchItem && (
          <Link
            href={searchItem.href}
            onClick={onCloseMobileMenu}
            aria-label="Open Global Search"
            title="Global Search (Ctrl + K)"
            className="flex h-10 w-10 shrink-0 items-center justify-center gap-3 rounded-xl border border-border bg-muted/50 text-muted-foreground transition-colors hover:border-primary/30 hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:w-full sm:max-w-md sm:justify-start sm:px-3"
          >
            <Search aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span className="hidden min-w-0 flex-1 truncate text-left text-sm sm:block">
              Search pages, modules, routes...
            </span>
            <kbd className="hidden shrink-0 rounded-md border border-border bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground md:inline-flex">
              Ctrl + K
            </kbd>
          </Link>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-1 sm:gap-2">
        {quickActionsItem && (
          <Link
            href={quickActionsItem.href}
            onClick={onCloseMobileMenu}
            aria-label="Quick Actions"
            className="inline-flex h-10 items-center justify-center gap-2 rounded-xl px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 sm:px-3"
          >
            <Zap aria-hidden="true" className="h-4 w-4" />
            <span className="hidden lg:inline">Quick Actions</span>
          </Link>
        )}

        <AdminSidebarThemeSettings collapsed placement="header" />
        <AdminNotificationBell />
        <AdminAccountMenu onNavigate={onCloseMobileMenu} />
      </div>
    </header>
  );
}
