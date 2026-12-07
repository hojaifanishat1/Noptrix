"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Send, Lock } from "lucide-react";
import {
  customerSupportApi,
  type TicketDetails,
} from "@/services/api/customer-support.api";

export default function CustomerTicketDetailsPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = params.ticketId;

  const [details, setDetails] = useState<TicketDetails | null>(null);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [closing, setClosing] = useState(false);
  const [error, setError] = useState("");

  const loadTicket = useCallback(async () => {
    try {
      setError("");
      const result = await customerSupportApi.getTicket(ticketId);
      setDetails(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to load ticket.");
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  const handleReply = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!message.trim() || sending) return;

    try {
      setSending(true);
      setError("");
      await customerSupportApi.replyToTicket(ticketId, message.trim());
      setMessage("");
      await loadTicket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to send reply.");
    } finally {
      setSending(false);
    }
  };

  const handleClose = async () => {
    if (!window.confirm("Are you sure you want to close this ticket?")) return;

    try {
      setClosing(true);
      setError("");
      await customerSupportApi.closeTicket(ticketId);
      await loadTicket();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to close ticket.");
    } finally {
      setClosing(false);
    }
  };

  if (loading) {
    return <p className="py-12 text-center text-sm text-muted-foreground">Loading ticket...</p>;
  }

  if (!details) {
    return (
      <main className="space-y-4">
        <p role="alert" className="text-sm text-red-600">{error || "Ticket not found."}</p>
        <Link href="/account/support/tickets" className="text-sm underline">
          Back to tickets
        </Link>
      </main>
    );
  }

  const { ticket, messages } = details;
  const isClosed = ticket.status === "CLOSED" || ticket.status === "RESOLVED";

  return (
    <main className="space-y-5">
      <Link
        href="/account/support/tickets"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} />
        My Tickets
      </Link>

      <header className="rounded-2xl border border-border p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs text-muted-foreground">{ticket.ticketNumber}</p>
            <h1 className="mt-2 text-xl font-bold">{ticket.subject}</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {ticket.category} · {new Date(ticket.createdAt).toLocaleString()}
            </p>
          </div>
          <span className="rounded-full bg-muted px-3 py-1.5 text-xs font-semibold">
            {ticket.status.replaceAll("_", " ")}
          </span>
        </div>
      </header>

      {error && (
        <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600">
          {error}
        </p>
      )}

      <section className="space-y-3">
        <h2 className="font-semibold">Conversation</h2>

        {messages.map((item) => {
          const customerMessage = item.authorType === "CUSTOMER";

          return (
            <div
              key={item._id}
              className={`flex ${customerMessage ? "justify-end" : "justify-start"}`}
            >
              <div className={`max-w-[88%] rounded-2xl p-4 ${
                customerMessage
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-background"
              }`}>
                <p className="whitespace-pre-wrap break-words text-sm">{item.message}</p>
                <p className={`mt-2 text-[10px] ${
                  customerMessage ? "opacity-70" : "text-muted-foreground"
                }`}>
                  {customerMessage ? "You" : "NOPTRIX Support"} ·{" "}
                  {new Date(item.createdAt).toLocaleString()}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      {isClosed ? (
        <div className="rounded-xl border border-border p-4 text-sm text-muted-foreground">
          <Lock size={17} className="mb-2" />
          This ticket is {ticket.status.toLowerCase()}. Replies are disabled.
        </div>
      ) : (
        <form onSubmit={handleReply} className="space-y-3 rounded-2xl border border-border p-4">
          <label htmlFor="ticket-reply" className="text-sm font-semibold">
            Your reply
          </label>
          <textarea
            id="ticket-reply"
            value={message}
            onChange={(event) => setMessage(event.target.value)}
            maxLength={10000}
            required
            rows={4}
            placeholder="Write your message..."
            className="w-full resize-y rounded-xl border border-border bg-background p-3 text-sm outline-none focus:border-primary"
          />
          <div className="flex flex-wrap justify-between gap-3">
            <button
              type="button"
              onClick={() => void handleClose()}
              disabled={closing}
              className="rounded-xl border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:opacity-60"
            >
              {closing ? "Closing..." : "Close Ticket"}
            </button>
            <button
              type="submit"
              disabled={sending || !message.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60"
            >
              <Send size={15} />
              {sending ? "Sending..." : "Send Reply"}
            </button>
          </div>
        </form>
      )}
    </main>
  );
}
