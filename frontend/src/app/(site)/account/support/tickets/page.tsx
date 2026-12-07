"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Ticket, Plus, RefreshCw, ChevronRight, ArrowLeft } from "lucide-react";
import {
  customerSupportApi,
  type CustomerTicket,
} from "@/services/api/customer-support.api";

const statusStyles: Record<string, string> = {
  OPEN: "bg-blue-500/10 text-blue-600",
  IN_PROGRESS: "bg-amber-500/10 text-amber-600",
  WAITING_FOR_CUSTOMER: "bg-orange-500/10 text-orange-600",
  WAITING_FOR_USER: "bg-orange-500/10 text-orange-600",
  RESOLVED: "bg-emerald-500/10 text-emerald-600",
  CLOSED: "bg-muted text-muted-foreground",
};

export default function CustomerTicketsPage() {
  const [tickets, setTickets] = useState<CustomerTicket[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadTickets = useCallback(async () => {
    try {
      setError("");
      const result = await customerSupportApi.getMyTickets();
      setTickets(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load tickets.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  return (
    <main className="space-y-6">
      <Link
        href="/account/support"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ArrowLeft size={16} />
        Customer Support
      </Link>

      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">My Support Tickets</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Track your support requests.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadTickets()}
            className="rounded-xl border border-border p-3 hover:bg-muted"
            aria-label="Refresh tickets"
          >
            <RefreshCw size={17} />
          </button>
          <Link
            href="/account/support/new-ticket"
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground"
          >
            <Plus size={17} />
            New Ticket
          </Link>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-xl border border-red-500/30 p-4 text-sm text-red-600">
          {error}
        </p>
      )}

      {loading ? (
        <div className="rounded-2xl border border-border p-10 text-center text-sm text-muted-foreground">
          Loading your tickets...
        </div>
      ) : tickets.length === 0 ? (
        <div className="rounded-2xl border border-border p-10 text-center">
          <Ticket size={34} className="mx-auto text-muted-foreground" />
          <h2 className="mt-4 font-semibold">No support tickets yet</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Create a ticket if you need help from our support team.
          </p>
          <Link
            href="/account/support/new-ticket"
            className="mt-5 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground"
          >
            Create a Ticket
          </Link>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-border divide-y divide-border">
          {tickets.map((ticket) => (
            <Link
              key={ticket._id}
              href={`/account/support/tickets/${ticket._id}`}
              className="flex items-center gap-3 p-4 transition-colors hover:bg-muted/40 sm:p-5"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted">
                <Ticket size={19} />
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{ticket.subject}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {ticket.ticketNumber} · {ticket.category}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {new Date(ticket.updatedAt).toLocaleDateString()}
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <span className={`rounded-full px-2.5 py-1 text-[10px] font-semibold ${statusStyles[ticket.status] ?? "bg-muted text-muted-foreground"}`}>
                  {ticket.status.replaceAll("_", " ")}
                </span>
                <ChevronRight size={17} className="text-muted-foreground" />
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
