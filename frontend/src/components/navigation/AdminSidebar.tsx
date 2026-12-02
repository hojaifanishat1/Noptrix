"use client";

import Link from "next/link";

import { LayoutDashboard, Search } from "lucide-react";

import { usePathname } from "next/navigation";

import { useEffect, useMemo, useState } from "react";

import {
  ADMIN_DASHBOARD_PATH,
  ADMIN_NAVIGATION_SECTIONS,
  type AdminNavigationItem,
  type AdminNavigationSection,
} from "@/components/navigation/admin-navigation";

import { filterAdminNavigation } from "@/lib/permissions/navigation";

import { useAuthStore } from "@/stores/auth.store";

import AdminSidebarSearch from "./AdminSidebarSearch";
import AdminSidebarFavorites from "./AdminSidebarFavorites";
import AdminSidebarSection from "./AdminSidebarSection";

/*
|--------------------------------------------------------------------------
| Storage Keys
|--------------------------------------------------------------------------
*/

const SIDEBAR_COLLAPSED_KEY = "noptrix-admin-sidebar-collapsed";

const SIDEBAR_SECTIONS_KEY = "noptrix-admin-sidebar-sections";

const SIDEBAR_FAVORITES_KEY = "noptrix-admin-sidebar-favorites";

/*
|--------------------------------------------------------------------------
| Component
|--------------------------------------------------------------------------
*/

interface AdminSidebarProps {
  readonly collapsed: boolean;
  readonly isMobile: boolean;
  readonly mobileMenuOpen: boolean;
  readonly onCollapsedChange: (collapsed: boolean) => void;
  readonly onMobileClose: () => void;
}

export default function AdminSidebar({
  collapsed,
  isMobile,
  mobileMenuOpen,
  onCollapsedChange,
  onMobileClose,
}: AdminSidebarProps) {
  const pathname = usePathname();

  const user = useAuthStore((state) => state.user);

  /*
  |--------------------------------------------------------------------------
  | Account
  |--------------------------------------------------------------------------
  */

  const accountType = user?.accountType;

  const isOwner = accountType === "OWNER";

  /*
  |--------------------------------------------------------------------------
  | Panel
  |--------------------------------------------------------------------------
  |
  | OWNER:
  |   Uses the same complete management sidebar.
  |   Only the dashboard destination changes to /owner.
  |
  | ADMIN:
  |   Uses the normal /admin dashboard.
  |
  */

  const isOwnerPanel = isOwner && pathname.startsWith("/owner");

  const dashboardPath = isOwnerPanel
    ? "/owner"
    : ADMIN_DASHBOARD_PATH;

  /*
  |--------------------------------------------------------------------------
  | UI State
  |--------------------------------------------------------------------------
  */

  const [openSections, setOpenSections] = useState<Record<string, boolean>>(
    {},
  );

  const [favoriteItems, setFavoriteItems] = useState<string[]>([]);

  const [searchQuery, setSearchQuery] = useState("");

  const isCollapsed = collapsed && !isMobile;

  /*
  |--------------------------------------------------------------------------
  | Sidebar Persistence
  |--------------------------------------------------------------------------
  */

  useEffect(() => {
    const stored = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    onCollapsedChange(stored === "true");
  }, [onCollapsedChange]);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_COLLAPSED_KEY,
      String(collapsed),
    );
  }, [collapsed]);

  useEffect(() => {
    const stored = window.localStorage.getItem(SIDEBAR_SECTIONS_KEY);

    if (!stored) {
      return;
    }

    try {
      const parsed: unknown = JSON.parse(stored);

      if (
        parsed &&
        typeof parsed === "object" &&
        !Array.isArray(parsed)
      ) {
        const openEntries = Object.entries(
          parsed as Record<string, boolean>,
        ).filter(([, isOpen]) => isOpen === true);

        // Migrate old multi-open state to a clean accordion state.
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setOpenSections(
          openEntries.length > 1
            ? {}
            : (parsed as Record<string, boolean>),
        );
      }
    } catch {
      window.localStorage.removeItem(SIDEBAR_SECTIONS_KEY);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_SECTIONS_KEY,
      JSON.stringify(openSections),
    );
  }, [openSections]);

  useEffect(() => {
    const stored = window.localStorage.getItem(
      SIDEBAR_FAVORITES_KEY,
    );

    if (!stored) {
      return;
    }

    try {
      const parsed: unknown = JSON.parse(stored);

      if (
        Array.isArray(parsed) &&
        parsed.every((value) => typeof value === "string")
      ) {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        setFavoriteItems(parsed);
      }
    } catch {
      window.localStorage.removeItem(SIDEBAR_FAVORITES_KEY);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      SIDEBAR_FAVORITES_KEY,
      JSON.stringify(favoriteItems),
    );
  }, [favoriteItems]);

  /*
  |--------------------------------------------------------------------------
  | Permission-Aware Navigation
  |--------------------------------------------------------------------------
  |
  | OWNER:
  |   Full A-Z access.
  |
  | ADMIN:
  |   Only Owner-granted permissions.
  |
  | The existing centralized permission
  | filtering remains the single source
  | of truth.
  |
  */

  const visibleSections = useMemo(
    () =>
      filterAdminNavigation(
        user,
        ADMIN_NAVIGATION_SECTIONS,
      ),
    [user],
  );

  /*
  |--------------------------------------------------------------------------
  | Search
  |--------------------------------------------------------------------------
  */

  const normalizedSearch = searchQuery
    .trim()
    .toLowerCase();

  /*
  |--------------------------------------------------------------------------
  | Dashboard Duplication Prevention
  |--------------------------------------------------------------------------
  |
  | admin-navigation.ts already contains
  | Command Center > Dashboard.
  |
  | The sidebar renders Dashboard separately
  | so OWNER can use /owner while ADMIN uses /admin.
  |
  | Therefore the navigation-level dashboard item
  | is removed from the rendered sections only.
  |
  */

  const sectionsWithoutDashboard = useMemo(
    () =>
      visibleSections
        .map((section) => ({
          ...section,
          items: section.items.filter(
            (item) =>
              item.id !== "dashboard" &&
              item.href !== ADMIN_DASHBOARD_PATH,
          ),
        }))
        .filter((section) => section.items.length > 0),
    [visibleSections],
  );

  /*
  |--------------------------------------------------------------------------
  | Search Filtering
  |--------------------------------------------------------------------------
  */

  const filteredSections = useMemo(() => {
    if (!normalizedSearch) {
      return sectionsWithoutDashboard;
    }

    return sectionsWithoutDashboard
      .map((section) => ({
        ...section,
        items: section.items.filter(
          (item) =>
            item.label
              .toLowerCase()
              .includes(normalizedSearch) ||
            section.label
              .toLowerCase()
              .includes(normalizedSearch),
        ),
      }))
      .filter((section) => section.items.length > 0);
  }, [
    normalizedSearch,
    sectionsWithoutDashboard,
  ]);

  /*
  |--------------------------------------------------------------------------
  | Visible Items
  |--------------------------------------------------------------------------
  */

  const visibleItems = useMemo(
    () =>
      sectionsWithoutDashboard.flatMap(
        (section) => section.items,
      ),
    [sectionsWithoutDashboard],
  );

  /*
  |--------------------------------------------------------------------------
  | Favorites
  |--------------------------------------------------------------------------
  |
  | Favorites are automatically restricted
  | to currently authorized navigation items.
  |
  */

  const favoriteVisibleItems = useMemo(
    () =>
      favoriteItems
        .map((href) =>
          visibleItems.find(
            (item) => item.href === href,
          ),
        )
        .filter(
          (item): item is AdminNavigationItem =>
            Boolean(item),
        ),
    [favoriteItems, visibleItems],
  );

  /*
  |--------------------------------------------------------------------------
  | Active Route
  |--------------------------------------------------------------------------
  */

  // Only the most specific matching route can be active.
  // Example: /admin/riders/status must not activate /admin/riders.
  const activeNavigationHref = useMemo(() => {
    const matchingItems = sectionsWithoutDashboard
      .flatMap((section) => section.items)
      .filter(
        (item) =>
          pathname === item.href ||
          pathname.startsWith(`${item.href}/`),
      );

    if (matchingItems.length === 0) {
      return null;
    }

    return matchingItems.reduce((best, current) =>
      current.href.length > best.href.length ? current : best,
    ).href;
  }, [pathname, sectionsWithoutDashboard]);

  const isItemActive = (href: string): boolean => {
    if (href === ADMIN_DASHBOARD_PATH) {
      return pathname === href;
    }

    return href === activeNavigationHref;
  };

  const isDashboardActive =
    pathname === dashboardPath;

  const isSectionActive = (
    section: AdminNavigationSection,
  ): boolean => {
    return section.items.some((item) =>
      isItemActive(item.href),
    );
  };

  const isSectionOpen = (
    sectionId: string,
    active: boolean,
  ): boolean => {
    if (normalizedSearch) {
      return true;
    }

    const hasManuallyOpenSection = Object.values(
      openSections,
    ).some(Boolean);

    if (hasManuallyOpenSection) {
      return openSections[sectionId] === true;
    }

    return active;
  };

  /*
  |--------------------------------------------------------------------------
  | Actions
  |--------------------------------------------------------------------------
  */

  const toggleSection = (sectionId: string) => {
    setOpenSections((current) => {
      const section = visibleSections.find(
        (item) => item.id === sectionId,
      );

      const currentlyOpen =
        current[sectionId] ??
        (section ? isSectionActive(section) : false);

      // Keep at most one section open.
      return currentlyOpen
        ? {}
        : { [sectionId]: true };
    });
  };

  const toggleFavorite = (href: string) => {
    setFavoriteItems((current) =>
      current.includes(href)
        ? current.filter(
            (item) => item !== href,
          )
        : [...current, href],
    );
  };

  /*
  |--------------------------------------------------------------------------
  | Render
  |--------------------------------------------------------------------------
  */

  return (
    <aside
      id="admin-navigation"
      data-mobile={isMobile}
      data-open={mobileMenuOpen}
      aria-hidden={isMobile && !mobileMenuOpen}
      inert={isMobile && !mobileMenuOpen}
      onClick={(event) => {
        if (
          event.target instanceof Element &&
          event.target.closest("a[href]")
        ) {
          onMobileClose();
        }
      }}
      className={[
        "admin-shell__sidebar noptrix-sidebar flex min-h-0 flex-col overflow-hidden border-r border-border bg-card shadow-sm",
        isCollapsed
          ? "w-[76px]"
          : "w-[280px]",
        "transition-[width]",
        "duration-300 ease-out",
        "motion-reduce:transition-none",
      ].join(" ")}
    >
      <nav
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-4"
        aria-label="Administration navigation"
      >
        {!isCollapsed && (
          <AdminSidebarSearch
            value={searchQuery}
            onChange={setSearchQuery}
          />
        )}

        <AdminSidebarFavorites
          items={favoriteVisibleItems}
          collapsed={isCollapsed}
          isItemActive={isItemActive}
          onToggleFavorite={toggleFavorite}
        />

        {/*
        |--------------------------------------------------------------------------
        | Dashboard
        |--------------------------------------------------------------------------
        |
        | OWNER  -> /owner
        | ADMIN  -> /admin
        |
        */}

        <Link
          href={dashboardPath}
          title={
            isCollapsed
              ? "Dashboard"
              : undefined
          }
          className={[
            "mb-3 flex items-center rounded-lg",
            "text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40",
            "hover:bg-gray-100 hover:text-gray-900",
            "dark:hover:bg-gray-900",
            isCollapsed
              ? "justify-center p-3"
              : "gap-3 px-3 py-2.5",
            isDashboardActive
              ? "bg-primary/10 text-primary dark:bg-primary/15"
              : "text-gray-700 dark:text-gray-300",
          ].join(" ")}
          aria-current={isDashboardActive ? "page" : undefined}
          aria-label={isCollapsed ? "Dashboard" : undefined}
        >
          <LayoutDashboard
            size={19}
            strokeWidth={1.8}
          />

          {!isCollapsed && (
            <span>Dashboard</span>
          )}
        </Link>

        <div className="space-y-1">
          {filteredSections.length === 0 ? (
            <div className="rounded-xl border border-dashed border-gray-200 px-4 py-6 text-center dark:border-gray-700">
              <Search
                size={20}
                strokeWidth={1.7}
                className="mx-auto text-gray-400"
              />

              <p className="mt-2 text-sm font-medium text-gray-700 dark:text-gray-300">
                No menu items found
              </p>

              <p className="mt-1 text-xs text-gray-400">
                Try another search.
              </p>
            </div>
          ) : (
            filteredSections.map((section) => {
              const active =
                isSectionActive(section);

              return (
                <AdminSidebarSection
                  key={section.id}
                  section={section}
                  collapsed={isCollapsed}
                  active={active}
                  open={isSectionOpen(
                    section.id,
                    active,
                  )}
                  favoriteItems={
                    favoriteItems
                  }
                  isItemActive={
                    isItemActive
                  }
                  onToggleSection={
                    toggleSection
                  }
                  onToggleFavorite={
                    toggleFavorite
                  }
                />
              );
            })
          )}
        </div>
      </nav>

    </aside>
  );
}
