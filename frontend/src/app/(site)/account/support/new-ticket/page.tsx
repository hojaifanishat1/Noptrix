"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Send } from "lucide-react";
import { customerSupportApi } from "@/services/api/customer-support.api";

const categories = [
  "orders",
  "payments",
  "delivery",
  "returns",
  "refunds",
  "products",
  "account",
  "other",
];

export default function CreateSupportTicketPage() {
  const router = useRouter();
  const [subject, setSubject] = useState("");
  const [category, setCategory] = useState("orders");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    try {
      setSubmitting(true);
      setError("");

      const ticket = await customerSupportApi.createTicket({
        subject: subject.trim(),
        category,
        description: description.trim(),
      });

      router.push(`/account/support/tickets/${ticket._id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create ticket.");
      setSubmitting(false);
    }
  };

  return (
    <main className="mx-auto max-w-2xl space-y-6">
      <Link
        href="/account/support"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} />
        Customer Support
      </Link>

      <header>
        <h1 className="text-2xl font-bold">Create Support Ticket</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Describe your issue and our support team will assist you.
        </p>
      </header>

      <form
        onSubmit={handleSubmit}
        className="space-y-5 rounded-2xl border border-border bg-background p-5 sm:p-7"
      >
        <div>
          <label htmlFor="ticket-subject" className="mb-2 block text-sm font-semibold">
            Subject
          </label>
          <input
            id="ticket-subject"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            minLength={3}
            maxLength={160}
            required
            placeholder="Briefly describe your issue"
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
          />
        </div>

        <div>
          <label htmlFor="ticket-category" className="mb-2 block text-sm font-semibold">
            Category
          </label>
          <select
            id="ticket-category"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
            required
            className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
          >
            {categories.map((item) => (
              <option key={item} value={item}>
                {item.charAt(0).toUpperCase() + item.slice(1)}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="ticket-description" className="mb-2 block text-sm font-semibold">
            Describe your issue
          </label>
          <textarea
            id="ticket-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            minLength={5}
            maxLength={10000}
            required
            rows={7}
            placeholder="Include relevant details so we can help you..."
            className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 text-sm outline-none focus:border-primary"
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">
            {description.length}/10000
          </p>
        </div>

        {error && (
          <p role="alert" className="rounded-lg bg-red-500/10 p-3 text-sm text-red-600">
            {error}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60"
        >
          <Send size={16} />
          {submitting ? "Submitting..." : "Submit Ticket"}
        </button>
      </form>
    </main>
  );
}
