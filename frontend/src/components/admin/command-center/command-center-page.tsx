"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, CheckCircle2, Loader2, Plus, Search, Star, Trash2,
} from "lucide-react";
import {
  ADMIN_NAVIGATION_SECTIONS,
  type AdminNavigationItem,
} from "@/components/navigation/admin-navigation";
import {
  EmptyState,
  ErrorState,
  FilterToolbar,
  LoadingState,
  PageContainer,
  PageHeader,
  SectionCard,
  StatsCards,
} from "@/components/admin/ui";
import { Button } from "@/components/ui";
import { filterAdminNavigation } from "@/lib/permissions/navigation";
import { getDashboardOverview } from "@/services/api/dashboard.api";
import { useAuthStore } from "@/stores/auth.store";
import type { DashboardOverview } from "@/types/dashboard";

type Section = "search" | "quick-actions" | "favorites" | "recent" | "tasks" | "insights";
type Task = { id: string; title: string; done: boolean };

const FAVORITES_KEY = "noptrix-command-center-favorites";
const RECENT_KEY = "noptrix-command-center-recent";
const TASKS_KEY = "noptrix-command-center-tasks";

const QUICK_ACTION_IDS = [
  "orders", "products", "customers", "sellers", "riders",
  "payments", "rider-tracking", "seller-applications", "audit-logs",
];

function readArray<T>(key: string): T[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(key) ?? "[]");
    return Array.isArray(value) ? value as T[] : [];
  } catch {
    return [];
  }
}

function saveArray<T>(key: string, value: T[]) {
  window.localStorage.setItem(key, JSON.stringify(value));
}

function PageLink({
  item,
  onVisit,
}: {
  item: AdminNavigationItem;
  onVisit?: (item: AdminNavigationItem) => void;
}) {
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      onClick={() => onVisit?.(item)}
      className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card p-4 transition-colors hover:bg-muted/60"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-foreground">{item.label}</span>
        <span className="block truncate text-xs text-muted-foreground">{item.href}</span>
      </span>
      <ArrowRight size={16} className="text-muted-foreground" />
    </Link>
  );
}

export default function CommandCenterPage({ section }: { section: Section }) {
  const user = useAuthStore((state) => state.user);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [query, setQuery] = useState("");
  const [newTask, setNewTask] = useState("");
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const allItems = useMemo(
    () => {
      const uniqueItems = new Map<string, AdminNavigationItem>();

      for (const navigationSection of filterAdminNavigation(
        user,
        ADMIN_NAVIGATION_SECTIONS,
      )) {
        for (const item of navigationSection.items) {
          uniqueItems.set(item.href, item);
        }
      }

      return [...uniqueItems.values()];
    },
    [user],
  );

  useEffect(() => {
    setFavorites(readArray<string>(FAVORITES_KEY));
    setRecent(readArray<string>(RECENT_KEY));
    setTasks(readArray<Task>(TASKS_KEY));
  }, []);

  const recordVisit = (item: AdminNavigationItem) => {
    setRecent((current) => {
      const next = [item.href, ...current.filter((href) => href !== item.href)].slice(0, 20);
      saveArray(RECENT_KEY, next);
      return next;
    });
  };

  const toggleFavorite = (item: AdminNavigationItem) => {
    setFavorites((current) => {
      const next = current.includes(item.href)
        ? current.filter((href) => href !== item.href)
        : [item.href, ...current];
      saveArray(FAVORITES_KEY, next);
      return next;
    });
  };

  const updateTasks = (next: Task[]) => {
    setTasks(next);
    saveArray(TASKS_KEY, next);
  };

  const filteredItems = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return allItems;
    return allItems.filter((item) =>
      item.label.toLowerCase().includes(term) ||
      item.href.toLowerCase().includes(term) ||
      item.id.toLowerCase().includes(term)
    );
  }, [allItems, query]);

  const favoriteItems = favorites
    .map((href) => allItems.find((item) => item.href === href))
    .filter((item): item is AdminNavigationItem => Boolean(item));

  const recentItems = recent
    .map((href) => allItems.find((item) => item.href === href))
    .filter((item): item is AdminNavigationItem => Boolean(item));

  const quickActions = QUICK_ACTION_IDS
    .map((id) => allItems.find((item) => item.id === id))
    .filter((item): item is AdminNavigationItem => Boolean(item));

  const loadInsights = async () => {
    setLoading(true);
    setError("");
    try {
      setDashboard(await getDashboardOverview());
    } catch {
      setDashboard(null);
      setError("Unable to load insights from the Dashboard API. Please check backend availability and API access.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (section === "insights") void loadInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [section]);

  const titles: Record<Section, [string, string]> = {
    search: ["Global Search", "Find admin pages, modules, and routes."],
    "quick-actions": ["Quick Actions", "Open frequently used admin modules quickly."],
    favorites: ["Favorites", "Save your favorite admin pages in this browser."],
    recent: ["Recently Visited", "View recently opened pages from the Command Center."],
    tasks: ["Tasks", "Create and manage your personal task list."],
    insights: ["Smart Insights", "View real platform statistics from the Dashboard API."],
  };

  const [title, description] = titles[section];

  return (
    <main className="min-h-full bg-background">
      <PageContainer>
        <PageHeader
          title={title}
          description={description}
          eyebrow="Command Center"
        />

        {section === "search" && (
          <section>
            <FilterToolbar
              className="mb-4"
              searchValue={query}
              onSearchChange={setQuery}
              searchLabel="Search admin pages"
              searchPlaceholder="Search pages, modules, routes..."
            />
            <p className="mb-3 text-xs text-muted-foreground">
              {filteredItems.length} matching navigation items
            </p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <PageLink key={item.href} item={item} onVisit={recordVisit} />
              ))}
              {filteredItems.length === 0 && (
                <EmptyState
                  className="col-span-full"
                  title="No pages found"
                  description="Try a different search term."
                  icon={<Search aria-hidden="true" className="h-5 w-5" />}
                />
              )}
            </div>
          </section>
        )}

        {section === "quick-actions" && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((item) => (
              <PageLink key={item.href} item={item} onVisit={recordVisit} />
            ))}
            {quickActions.length === 0 && (
              <EmptyState
                className="col-span-full"
                title="No quick actions available"
                description="No quick actions are available for your account."
              />
            )}
          </div>
        )}

        {section === "favorites" && (
          <section>
            <SectionCard
              className="mb-5"
              title="Add or Remove Pages"
              contentClassName="pt-0"
            >
              <div className="grid gap-2 md:grid-cols-2">
                {allItems.map((item) => {
                  const selected = favorites.includes(item.href);
                  return (
                    <button key={item.href} type="button" onClick={() => toggleFavorite(item)}
                      className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-left text-sm transition-colors hover:bg-muted/60">
                      <span className="truncate text-foreground">{item.label}</span>
                      <Star size={16} className={selected ? "fill-yellow-400 text-yellow-500" : "text-muted-foreground"} />
                    </button>
                  );
                })}
              </div>
            </SectionCard>
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Saved pages ({favoriteItems.length})
            </h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {favoriteItems.map((item) => <PageLink key={item.href} item={item} onVisit={recordVisit} />)}
              {favoriteItems.length === 0 && (
                <EmptyState
                  className="col-span-full"
                  title="No favorite pages yet"
                  description="Select a star above to save a page."
                />
              )}
            </div>
          </section>
        )}

        {section === "recent" && (
          <section>
            <div className="mb-4 flex justify-end">
              <Button type="button" variant="outline" size="sm" onClick={() => { setRecent([]); saveArray(RECENT_KEY, []); }}>
                Clear history
              </Button>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {recentItems.map((item) => <PageLink key={item.href} item={item} onVisit={recordVisit} />)}
              {recentItems.length === 0 && (
                <EmptyState
                  className="col-span-full"
                  title="No recent pages"
                  description="Pages opened from the Command Center will appear here."
                />
              )}
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              Only pages opened from the Command Center are tracked.
            </p>
          </section>
        )}

        {section === "tasks" && (
          <section className="max-w-3xl">
            <form onSubmit={(event) => {
              event.preventDefault();
              const value = newTask.trim();
              if (!value) return;
              updateTasks([{ id: String(Date.now()), title: value, done: false }, ...tasks]);
              setNewTask("");
            }} className="mb-5 flex flex-col gap-2 sm:flex-row">
              <input value={newTask} onChange={(event) => setNewTask(event.target.value)}
                placeholder="Enter a new task..."
                className="min-w-0 flex-1 rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm dark:border-gray-800 dark:bg-gray-950 dark:text-white" />
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white dark:bg-white dark:text-black">
                <Plus size={17} /> Add task
              </button>
            </form>
            <div className="space-y-2">
              {tasks.map((task) => (
                <div key={task.id} className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
                  <button type="button" onClick={() => updateTasks(tasks.map((item) => item.id === task.id ? { ...item, done: !item.done } : item))}
                    aria-label={task.done ? "Mark incomplete" : "Mark complete"}>
                    {task.done ? <CheckCircle2 className="text-green-600" size={20} /> : <span className="block h-5 w-5 rounded-full border-2 border-gray-300" />}
                  </button>
                  <span className={"min-w-0 flex-1 text-sm " + (task.done ? "text-gray-400 line-through" : "text-gray-800 dark:text-gray-100")}>{task.title}</span>
                  <button type="button" onClick={() => updateTasks(tasks.filter((item) => item.id !== task.id))}
                    className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" aria-label="Delete task">
                    <Trash2 size={17} />
                  </button>
                </div>
              ))}
              {tasks.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 p-8 text-center text-sm text-gray-500">No tasks yet. Add your first task above.</p>}
            </div>
            <p className="mt-4 text-xs text-gray-400">Tasks are stored in this browser only and are not synced across admins or devices.</p>
          </section>
        )}

        {section === "insights" && (
          <section>
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-muted-foreground">
                Source: GET /dashboard/overview
              </p>
              <Button
                type="button"
                variant="outline"
                onClick={() => void loadInsights()}
                disabled={loading}
              >
                {loading ? <Loader2 className="animate-spin" size={16} /> : null}
                Refresh
              </Button>
            </div>
            {loading && <LoadingState label="Loading dashboard data..." />}
            {error && (
              <ErrorState
                title="Unable to load insights"
                description={error}
                onRetry={() => void loadInsights()}
              />
            )}
            {dashboard && !loading && (
              <>
                <StatsCards
                  columns={3}
                  items={[
                    { id: "users", label: "Users", value: dashboard.counts.users, visible: dashboard.access.users },
                    { id: "customers", label: "Customers", value: dashboard.counts.customers, visible: dashboard.access.customers },
                    { id: "admins", label: "Admins", value: dashboard.counts.admins, visible: dashboard.access.admins },
                    { id: "sellers", label: "Sellers", value: dashboard.counts.sellers, visible: dashboard.access.sellers },
                    { id: "riders", label: "Riders", value: dashboard.counts.riders, visible: dashboard.access.riders },
                    { id: "seller-applications", label: "Pending Seller Applications", value: dashboard.counts.pendingSellerApplications, visible: dashboard.access.sellerApplications },
                    { id: "job-applications", label: "Pending Job Applications", value: dashboard.counts.pendingJobApplications, visible: dashboard.access.jobApplications },
                  ]
                    .flatMap(({ visible, ...item }) =>
                      visible ? [item] : [],
                    )}
                />
                <SectionCard
                  className="mt-5"
                  title="Data freshness"
                  description={`API generated at: ${new Date(dashboard.generatedAt).toLocaleString()}`}
                >
                  <p className="text-xs text-muted-foreground">
                    Revenue, Orders, and Profit metrics are not available from
                    this API.
                  </p>
                </SectionCard>
              </>
            )}
          </section>
        )}
      </PageContainer>
    </main>
  );
}
