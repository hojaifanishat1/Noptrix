"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Search,
  RefreshCw,
  Ticket,
  Users,
  Store,
  Truck,
  Clock3,
  CheckCircle2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";

import {
  ticketsApi,
  type SupportTicket,
  type TicketFilters,
  type TicketSourceType,
  type TicketStatus,
  type TicketPriority,
} from "@/services/api/tickets.api";

const SOURCES: Array<{ label: string; value: TicketSourceType | "" }> = [
  { label: "All Sources", value: "" },
  { label: "Customers", value: "CUSTOMER" },
  { label: "Sellers", value: "SELLER" },
  { label: "Riders", value: "RIDER" },
];

const STATUSES: Array<{ label: string; value: TicketStatus | "" }> = [
  { label: "All Statuses", value: "" },
  { label: "Open", value: "OPEN" },
  { label: "In Progress", value: "IN_PROGRESS" },
  { label: "Waiting for User", value: "WAITING_FOR_USER" },
  { label: "Waiting for Customer", value: "WAITING_FOR_CUSTOMER" },
  { label: "Resolved", value: "RESOLVED" },
  { label: "Closed", value: "CLOSED" },
];

const PRIORITIES: Array<{ label: string; value: TicketPriority | "" }> = [
  { label: "All Priorities", value: "" },
  { label: "Low", value: "LOW" },
  { label: "Medium", value: "MEDIUM" },
  { label: "High", value: "HIGH" },
  { label: "Urgent", value: "URGENT" },
];

function statusClass(status: string) {
  switch (status) {
    case "OPEN":
      return "bg-blue-50 text-blue-700";
    case "IN_PROGRESS":
      return "bg-amber-50 text-amber-700";
    case "RESOLVED":
      return "bg-emerald-50 text-emerald-700";
    case "CLOSED":
      return "bg-gray-100 text-gray-600";
    default:
      return "bg-purple-50 text-purple-700";
  }
}

function priorityClass(priority: string) {
  switch (priority) {
    case "URGENT":
      return "bg-red-50 text-red-700";
    case "HIGH":
      return "bg-orange-50 text-orange-700";
    case "MEDIUM":
      return "bg-blue-50 text-blue-700";
    default:
      return "bg-gray-100 text-gray-600";
  }
}

function sourceIcon(source?: TicketSourceType) {
  if (source === "SELLER") return Store;
  if (source === "RIDER") return Truck;
  return Users;
}

function sourceLabel(source?: TicketSourceType) {
  return source || "CUSTOMER";
}

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString();
}

export default function AdminSupportTicketsPage() {
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [search, setSearch] = useState("");
  const [sourceType, setSourceType] = useState<TicketSourceType | "">("");
  const [status, setStatus] = useState<TicketStatus | "">("");
  const [priority, setPriority] = useState<TicketPriority | "">("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError("");

    const filters: TicketFilters = {
      page,
      limit: 20,
      search: search.trim() || undefined,
      sourceType: sourceType || undefined,
      status: status || undefined,
      priority: priority || undefined,
    };

    try {
      const result = await ticketsApi.getAdminInbox(filters);
      setTickets(result.items);
      setTotal(result.pagination?.total ?? result.items.length);
      setTotalPages(Math.max(1, result.pagination?.pages ?? 1));
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load support tickets.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, search, sourceType, status, priority]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTickets();
    }, 250);

    return () => window.clearTimeout(timer);
  }, [loadTickets]);

  function resetFilters() {
    setSearch("");
    setSourceType("");
    setStatus("");
    setPriority("");
    setPage(1);
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="flex items-center gap-2">
            <Ticket className="text-gray-700" size={25} />
            <h1 className="text-2xl font-bold text-gray-900">
              Support Tickets
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Manage Customer, Seller and Rider support requests in one inbox.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTickets()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="text-sm text-gray-500">Filtered Tickets</p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{total}</p>
          <p className="mt-1 text-xs text-gray-500">Matching current filters</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <Clock3 size={16} /> Current Page
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{page}</p>
          <p className="mt-1 text-xs text-gray-500">of {totalPages} pages</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <CheckCircle2 size={16} /> Loaded
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900">{tickets.length}</p>
          <p className="mt-1 text-xs text-gray-500">Tickets on this page</p>
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5">
          <p className="flex items-center gap-2 text-sm text-gray-500">
            <AlertCircle size={16} /> Urgent
          </p>
          <p className="mt-2 text-3xl font-bold text-gray-900">
            {tickets.filter((ticket) => ticket.priority === "URGENT").length}
          </p>
          <p className="mt-1 text-xs text-gray-500">On this page</p>
        </div>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
          <div className="relative">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search ticket number or subject..."
              className="w-full rounded-xl border border-gray-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-gray-400"
            />
          </div>

          <select
            value={sourceType}
            onChange={(event) => {
              setSourceType(event.target.value as TicketSourceType | "");
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
          >
            {SOURCES.map((item) => (
              <option key={item.label} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as TicketStatus | "");
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
          >
            {STATUSES.map((item) => (
              <option key={item.label} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>

          <select
            value={priority}
            onChange={(event) => {
              setPriority(event.target.value as TicketPriority | "");
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm outline-none focus:border-gray-400"
          >
            {PRIORITIES.map((item) => (
              <option key={item.label} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={resetFilters}
            className="text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            Clear filters
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h2 className="font-semibold text-gray-900">Ticket Inbox</h2>
          <span className="text-xs text-gray-500">{total} results</span>
        </div>

        {error && (
          <div className="m-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading ? (
          <div className="p-12 text-center text-sm text-gray-500">
            Loading support tickets...
          </div>
        ) : tickets.length === 0 ? (
          <div className="p-12 text-center">
            <Ticket className="mx-auto text-gray-300" size={36} />
            <p className="mt-3 font-semibold text-gray-800">No tickets found</p>
            <p className="mt-1 text-sm text-gray-500">
              Try changing your search or filters.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {tickets.map((ticket) => {
              const SourceIcon = sourceIcon(ticket.sourceType);

              return (
                <div
                  key={ticket._id}
                  className="flex flex-col gap-4 px-5 py-4 transition hover:bg-gray-50 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-gray-500">
                        {ticket.ticketNumber}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClass(ticket.status)}`}
                      >
                        {ticket.status.replaceAll("_", " ")}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${priorityClass(ticket.priority)}`}
                      >
                        {ticket.priority}
                      </span>
                    </div>

                    <h3 className="mt-2 truncate font-semibold text-gray-900">
                      {ticket.subject}
                    </h3>

                    <p className="mt-1 line-clamp-2 text-sm text-gray-500">
                      {ticket.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-1.5">
                        <SourceIcon size={14} />
                        {sourceLabel(ticket.sourceType)}
                      </span>
                      <span>Category: {ticket.category}</span>
                      <span>Updated: {formatDate(ticket.lastMessageAt || ticket.updatedAt)}</span>
                    </div>
                  </div>

                  <Link
                    href={`/admin/support/tickets/${ticket._id}`}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:border-gray-400 hover:bg-white"
                  >
                    <Eye size={16} />
                    View Ticket
                  </Link>
                </div>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4">
          <p className="text-xs text-gray-500">
            Page {page} of {totalPages}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Previous page"
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
              className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Next page"
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
