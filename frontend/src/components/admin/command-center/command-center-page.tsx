"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle, ArrowRight, Command, Loader2, Plus,
  RefreshCw, Search, Star, Trash2, CheckCircle2
} from "lucide-react";
import {
  ADMIN_NAVIGATION_SECTIONS,
  type AdminNavigationItem,
} from "@/components/navigation/admin-navigation";
import { getDashboardOverview } from "@/services/api/dashboard.api";
import type { DashboardOverview } from "@/types/dashboard";

type Section = "search" | "quick-actions" | "favorites" | "recent" | "tasks" | "insights";
type Task = { id: string; title: string; done: boolean };

const FAVORITES_KEY = "noptrix-command-center-favorites";
const RECENT_KEY = "noptrix-command-center-recent";
const TASKS_KEY = "noptrix-command-center-tasks";

const allItems: AdminNavigationItem[] = Array.from(
  new Map(
    ADMIN_NAVIGATION_SECTIONS
      .flatMap((section) => [...section.items])
      .map((item) => [item.href, item])
  ).values()
);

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

function Header({ title, description }: { title: string; description: string }) {
  return (
    <header className="mb-7">
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Command size={16} />
        Command Center
      </div>
      <h1 className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{title}</h1>
      <p className="mt-2 max-w-3xl text-sm text-gray-500">{description}</p>
    </header>
  );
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
      className="flex min-w-0 items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 hover:bg-gray-50 dark:border-gray-800 dark:bg-gray-950 dark:hover:bg-gray-900"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-gray-700 dark:bg-gray-900 dark:text-gray-300">
        <Icon size={19} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-gray-900 dark:text-white">{item.label}</span>
        <span className="block truncate text-xs text-gray-500">{item.href}</span>
      </span>
      <ArrowRight size={16} className="text-gray-400" />
    </Link>
  );
}

export default function CommandCenterPage({ section }: { section: Section }) {
  const [favorites, setFavorites] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [query, setQuery] = useState("");
  const [newTask, setNewTask] = useState("");
  const [dashboard, setDashboard] = useState<DashboardOverview | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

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
  }, [query]);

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
    <main className="min-h-full bg-gray-50 p-5 md:p-8 dark:bg-black">
      <div className="mx-auto max-w-[1500px]">
        <Header title={title} description={description} />

        {section === "search" && (
          <section>
            <div className="relative mb-5 max-w-3xl">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={19} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search pages, modules, routes..."
                className="w-full rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-4 text-sm outline-none dark:border-gray-800 dark:bg-gray-950 dark:text-white"
              />
            </div>
            <p className="mb-3 text-xs text-gray-500">{filteredItems.length} matching navigation items</p>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {filteredItems.map((item) => (
                <PageLink key={item.href} item={item} onVisit={recordVisit} />
              ))}
              {filteredItems.length === 0 && <p className="text-sm text-gray-500">No pages found.</p>}
            </div>
          </section>
        )}

        {section === "quick-actions" && (
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {quickActions.map((item) => (
              <PageLink key={item.href} item={item} onVisit={recordVisit} />
            ))}
            {quickActions.length === 0 && <p className="text-sm text-gray-500">No Quick Action items available.</p>}
          </div>
        )}

        {section === "favorites" && (
          <section>
            <div className="mb-5 rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-950">
              <p className="mb-3 text-sm font-semibold text-gray-900 dark:text-white">Add or Remove Pages</p>
              <div className="grid gap-2 md:grid-cols-2">
                {allItems.map((item) => {
                  const selected = favorites.includes(item.href);
                  return (
                    <button key={item.href} type="button" onClick={() => toggleFavorite(item)}
                      className="flex items-center justify-between rounded-lg border border-gray-100 px-3 py-2.5 text-left text-sm hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900">
                      <span className="truncate text-gray-700 dark:text-gray-200">{item.label}</span>
                      <Star size={16} className={selected ? "fill-yellow-400 text-yellow-500" : "text-gray-400"} />
                    </button>
                  );
                })}
              </div>
            </div>
            <h2 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">Saved pages ({favoriteItems.length})</h2>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {favoriteItems.map((item) => <PageLink key={item.href} item={item} onVisit={recordVisit} />)}
              {favoriteItems.length === 0 && <p className="text-sm text-gray-500">No favorite pages yet. Select a star above to save a page.</p>}
            </div>
          </section>
        )}

        {section === "recent" && (
          <section>
            <div className="mb-4 flex justify-end">
              <button type="button" onClick={() => { setRecent([]); saveArray(RECENT_KEY, []); }}
                className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs font-medium text-gray-600 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-300">
                Clear history
              </button>
            </div>
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {recentItems.map((item) => <PageLink key={item.href} item={item} onVisit={recordVisit} />)}
              {recentItems.length === 0 && <p className="text-sm text-gray-500">No pages have been visited yet.</p>}
            </div>
            <p className="mt-4 text-xs text-gray-400">Note: Only pages opened from the Command Center are tracked. Sidebar tracking must be added to monitor the entire Admin Panel.</p>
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
              <p className="text-xs text-gray-500">Source: GET /dashboard/overview</p>
              <button type="button" onClick={() => void loadInsights()} disabled={loading}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm dark:border-gray-800 dark:bg-gray-950">
                {loading ? <Loader2 className="animate-spin" size={16} /> : <RefreshCw size={16} />} Refresh
              </button>
            </div>
            {loading && <div className="flex items-center gap-2 py-12 text-sm text-gray-500"><Loader2 className="animate-spin" size={18} /> Loading dashboard data...</div>}
            {error && <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700"><AlertCircle size={18} />{error}</div>}
            {dashboard && !loading && (
              <>
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  {([
                    ["Users", dashboard.counts.users, dashboard.access.users],
                    ["Customers", dashboard.counts.customers, dashboard.access.customers],
                    ["Admins", dashboard.counts.admins, dashboard.access.admins],
                    ["Sellers", dashboard.counts.sellers, dashboard.access.sellers],
                    ["Riders", dashboard.counts.riders, dashboard.access.riders],
                    ["Pending Seller Applications", dashboard.counts.pendingSellerApplications, dashboard.access.sellerApplications],
                    ["Pending Job Applications", dashboard.counts.pendingJobApplications, dashboard.access.jobApplications],
                  ] as [string, number, boolean][]).filter((entry) => entry[2]).map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-950">
                      <p className="text-xs text-gray-500">{label}</p>
                      <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">{value.toLocaleString()}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-5 rounded-xl border border-gray-200 bg-white p-4 text-xs text-gray-500 dark:border-gray-800 dark:bg-gray-950">
                  API generated at: {new Date(dashboard.generatedAt).toLocaleString()}
                </div>
                <p className="mt-3 text-xs text-gray-400">Revenue, Orders, and Profit metrics are not available from this API.</p>
              </>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
