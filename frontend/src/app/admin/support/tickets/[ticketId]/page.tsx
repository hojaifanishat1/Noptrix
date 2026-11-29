"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Send,
  Lock,
  RefreshCw,
  Ticket,
  User,
  Clock,
  AlertCircle,
  MessageSquare,
} from "lucide-react";

import {
  ticketsApi,
  type SupportTicket,
  type TicketMessage,
  type TicketStatus,
  type TicketPriority,
} from "@/services/api/tickets.api";

const STATUSES: TicketStatus[] = [
  "OPEN",
  "IN_PROGRESS",
  "WAITING_FOR_CUSTOMER",
  "WAITING_FOR_USER",
  "RESOLVED",
  "CLOSED",
];

const PRIORITIES: TicketPriority[] = [
  "LOW",
  "MEDIUM",
  "HIGH",
  "URGENT",
];

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function display(value: string) {
  return value.replaceAll("_", " ");
}

export default function AdminTicketDetailsPage() {
  const params = useParams<{ ticketId: string }>();
  const ticketId = params.ticketId;

  const [ticket, setTicket] = useState<SupportTicket | null>(null);
  const [messages, setMessages] = useState<TicketMessage[]>([]);
  const [reply, setReply] = useState("");
  const [internalNote, setInternalNote] = useState(false);
  const [status, setStatus] = useState<TicketStatus>("OPEN");
  const [priority, setPriority] = useState<TicketPriority>("MEDIUM");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const loadTicket = useCallback(async () => {
    if (!ticketId) return;

    setLoading(true);
    setError("");

    try {
      const result = await ticketsApi.getAdminTicket(ticketId);
      setTicket(result.ticket);
      setMessages(result.messages ?? []);
      setStatus(result.ticket.status);
      setPriority(result.ticket.priority);
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to load ticket.",
      );
    } finally {
      setLoading(false);
    }
  }, [ticketId]);

  useEffect(() => {
    void loadTicket();
  }, [loadTicket]);

  async function handleSend() {
    const message = reply.trim();

    if (!message || sending) return;

    setSending(true);
    setError("");
    setSuccess("");

    try {
      if (internalNote) {
        await ticketsApi.addInternalNote(ticketId, message);
      } else {
        await ticketsApi.reply(ticketId, message);
      }

      setReply("");
      setInternalNote(false);
      setSuccess(internalNote ? "Internal note added." : "Reply sent.");
      await loadTicket();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to send message.",
      );
    } finally {
      setSending(false);
    }
  }

  async function handleUpdate() {
    if (!ticket || saving) return;

    setSaving(true);
    setError("");
    setSuccess("");

    try {
      const updated = await ticketsApi.update(ticketId, {
        status,
        priority,
      });

      setTicket(updated);
      setSuccess("Ticket updated successfully.");
      await loadTicket();
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : "Unable to update ticket.",
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="p-8 text-center text-sm text-gray-500">
        Loading ticket details...
      </div>
    );
  }

  if (!ticket) {
    return (
      <div className="space-y-4 p-6">
        <Link
          href="/admin/support/tickets"
          className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900"
        >
          <ArrowLeft size={16} /> Back to inbox
        </Link>
        <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error || "Ticket not found."}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-4 md:p-6">
      <Link
        href="/admin/support/tickets"
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft size={17} />
        Back to Support Tickets
      </Link>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <Ticket size={23} className="text-gray-700" />
            <h1 className="text-2xl font-bold text-gray-900">
              {ticket.ticketNumber}
            </h1>
          </div>
          <h2 className="mt-2 text-lg font-semibold text-gray-800">
            {ticket.subject}
          </h2>
          <p className="mt-1 text-sm text-gray-500">
            {ticket.sourceType || "CUSTOMER"} · {ticket.category}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadTicket()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle size={18} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <div className="space-y-6 xl:col-span-2">
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="font-semibold text-gray-900">Ticket Description</h3>
            <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {ticket.description}
            </p>
            <div className="mt-4 flex flex-wrap gap-4 border-t border-gray-100 pt-4 text-xs text-gray-500">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={14} />
                Created: {formatDate(ticket.createdAt)}
              </span>
              <span>
                Last activity: {formatDate(ticket.lastMessageAt || ticket.updatedAt)}
              </span>
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 font-semibold text-gray-900">
                <MessageSquare size={18} />
                Conversation
              </h3>
              <span className="text-xs text-gray-500">
                {messages.length} messages
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {messages.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-500">
                  No messages yet.
                </p>
              ) : (
                messages.map((item) => (
                  <div
                    key={item._id}
                    className={`rounded-xl border p-4 ${
                      item.isInternalNote
                        ? "border-amber-200 bg-amber-50"
                        : item.authorType === "ADMIN" || item.authorType === "OWNER"
                          ? "border-blue-100 bg-blue-50"
                          : "border-gray-200 bg-gray-50"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-sm font-semibold text-gray-800">
                        <User size={15} />
                        {display(item.authorType)}
                        {item.isInternalNote && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
                            <Lock size={11} /> Internal note
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">
                        {formatDate(item.createdAt)}
                      </span>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-gray-700">
                      {item.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="font-semibold text-gray-900">
              Write a response
            </h3>

            <label className="mt-4 flex items-center gap-2 text-sm text-gray-600">
              <input
                type="checkbox"
                checked={internalNote}
                onChange={(event) => setInternalNote(event.target.checked)}
                className="h-4 w-4 rounded border-gray-300"
              />
              Internal note (not visible to the ticket owner)
            </label>

            <textarea
              value={reply}
              onChange={(event) => setReply(event.target.value)}
              rows={5}
              maxLength={10000}
              placeholder={
                internalNote
                  ? "Write an internal note for staff..."
                  : "Write your response to the ticket owner..."
              }
              className="mt-3 w-full resize-y rounded-xl border border-gray-200 p-3 text-sm outline-none focus:border-gray-400"
            />

            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-xs text-gray-400">
                {reply.length}/10000
              </span>
              <button
                type="button"
                onClick={() => void handleSend()}
                disabled={!reply.trim() || sending}
                className="inline-flex items-center gap-2 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={15} />
                {sending
                  ? "Sending..."
                  : internalNote
                    ? "Add Internal Note"
                    : "Send Reply"}
              </button>
            </div>
          </section>
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="font-semibold text-gray-900">Ticket Management</h3>

            <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Status
            </label>
            <select
              value={status}
              onChange={(event) =>
                setStatus(event.target.value as TicketStatus)
              }
              className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
            >
              {STATUSES.map((item) => (
                <option key={item} value={item}>
                  {display(item)}
                </option>
              ))}
            </select>

            <label className="mt-5 block text-xs font-semibold uppercase tracking-wide text-gray-500">
              Priority
            </label>
            <select
              value={priority}
              onChange={(event) =>
                setPriority(event.target.value as TicketPriority)
              }
              className="mt-2 w-full rounded-xl border border-gray-200 px-3 py-2.5 text-sm"
            >
              {PRIORITIES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void handleUpdate()}
              disabled={saving}
              className="mt-5 w-full rounded-xl bg-gray-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-gray-700 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </section>

          <section className="rounded-2xl border border-gray-200 bg-white p-5">
            <h3 className="font-semibold text-gray-900">Ticket Information</h3>
            <dl className="mt-4 space-y-4 text-sm">
              <div>
                <dt className="text-xs text-gray-500">Ticket Number</dt>
                <dd className="mt-1 font-mono font-semibold text-gray-800">
                  {ticket.ticketNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Source</dt>
                <dd className="mt-1 font-medium text-gray-800">
                  {ticket.sourceType || "CUSTOMER"}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Category</dt>
                <dd className="mt-1 font-medium text-gray-800">
                  {ticket.category}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-gray-500">Created</dt>
                <dd className="mt-1 text-gray-800">
                  {formatDate(ticket.createdAt)}
                </dd>
              </div>
            </dl>
          </section>
        </aside>
      </div>
    </div>
  );
}
