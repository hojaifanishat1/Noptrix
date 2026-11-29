"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MessageCircle,
  RefreshCw,
  Send,
  XCircle,
} from "lucide-react";
import {
  questionsAdminApi,
  type AdminQuestion,
  type QuestionStatus,
} from "@/services/api/questions-admin.api";

const PAGE_SIZE = 20;

const statusStyles: Record<QuestionStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  APPROVED: "bg-blue-100 text-blue-800",
  ANSWERED: "bg-emerald-100 text-emerald-800",
  REJECTED: "bg-rose-100 text-rose-800",
};

function dateLabel(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

export default function AdminQuestionsPage() {
  const [items, setItems] = useState<AdminQuestion[]>([]);
  const [pagination, setPagination] = useState<{
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  } | null>(null);
  const [status, setStatus] = useState<"ALL" | QuestionStatus>("PENDING");
  const [page, setPage] = useState(1);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const result = await questionsAdminApi.list({
        page,
        limit: PAGE_SIZE,
        ...(status !== "ALL" ? { status } : {}),
      });

      setItems(result.items);
      setPagination(result.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load questions.",
      );
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  async function handleAnswer(question: AdminQuestion) {
    const answer = (drafts[question._id] || "").trim();

    if (answer.length < 2) {
      setError("Answer must contain at least 2 characters.");
      return;
    }

    setActionId(question._id);
    setError("");
    setNotice("");

    try {
      await questionsAdminApi.answer(question._id, answer);
      setNotice("Answer submitted successfully.");
      setDrafts((current) => ({ ...current, [question._id]: "" }));
      await loadQuestions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to submit answer.",
      );
    } finally {
      setActionId(null);
    }
  }

  async function handleModeration(
    question: AdminQuestion,
    nextStatus: "APPROVED" | "REJECTED",
  ) {
    let reason: string | undefined;

    if (nextStatus === "REJECTED") {
      const value = window.prompt(
        "Enter a rejection reason (at least 3 characters):",
      );

      if (value === null) return;

      reason = value.trim();

      if (reason.length < 3) {
        setError("A rejection reason of at least 3 characters is required.");
        return;
      }
    } else if (!window.confirm("Approve this customer question?")) {
      return;
    }

    setActionId(question._id);
    setError("");
    setNotice("");

    try {
      await questionsAdminApi.moderate(
        question._id,
        nextStatus,
        reason,
      );
      setNotice(
        nextStatus === "APPROVED"
          ? "Question approved successfully."
          : "Question rejected successfully.",
      );
      await loadQuestions();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Question moderation failed.",
      );
    } finally {
      setActionId(null);
    }
  }

  return (
    <main className="space-y-6 p-4 sm:p-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <MessageCircle className="h-6 w-6 text-indigo-600" />
            <h1 className="text-2xl font-bold text-gray-900">
              Product Questions
            </h1>
          </div>
          <p className="mt-1 text-sm text-gray-500">
            Moderate customer questions and publish official answers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadQuestions()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <p className="text-sm font-medium text-amber-800">
            Pending on this page
          </p>
          <p className="mt-2 text-2xl font-bold text-amber-900">
            {items.filter((item) => item.status === "PENDING").length}
          </p>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-4">
          <p className="text-sm font-medium text-gray-500">
            Total matching questions
          </p>
          <p className="mt-2 text-2xl font-bold text-gray-900">
            {pagination?.total ?? 0}
          </p>
        </div>
      </section>

      <section className="rounded-xl border border-gray-200 bg-white p-4">
        <label className="block max-w-sm">
          <span className="mb-1 block text-sm font-medium text-gray-700">
            Question status
          </span>
          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value as "ALL" | QuestionStatus);
              setPage(1);
            }}
            className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          >
            <option value="PENDING">Pending</option>
            <option value="APPROVED">Approved</option>
            <option value="ANSWERED">Answered</option>
            <option value="REJECTED">Rejected</option>
            <option value="ALL">All statuses</option>
          </select>
        </label>
      </section>

      {notice && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
          {error}
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-gray-200 bg-white">
        {loading ? (
          <div className="flex min-h-56 items-center justify-center gap-2 text-gray-500">
            <Loader2 className="h-5 w-5 animate-spin" />
            Loading questions...
          </div>
        ) : items.length === 0 ? (
          <div className="flex min-h-56 flex-col items-center justify-center px-4 text-center">
            <MessageCircle className="mb-3 h-10 w-10 text-gray-300" />
            <h2 className="font-semibold text-gray-800">No questions found</h2>
            <p className="mt-1 text-sm text-gray-500">
              Try selecting another status.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-gray-100">
            {items.map((question) => (
              <article key={question._id} className="space-y-4 p-4 sm:p-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-semibold text-gray-900">
                      Customer question
                    </h2>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[question.status]}`}>
                      {question.status}
                    </span>
                  </div>
                  <span className="text-xs text-gray-500">
                    {dateLabel(question.createdAt)}
                  </span>
                </div>

                <p className="whitespace-pre-wrap break-words text-sm leading-6 text-gray-800">
                  {question.question}
                </p>

                <div className="grid gap-2 text-xs text-gray-500 sm:grid-cols-2">
                  <p>
                    <strong className="text-gray-700">Product ID:</strong>{" "}
                    <span className="break-all">{question.productId}</span>
                  </p>
                  <p>
                    <strong className="text-gray-700">Customer ID:</strong>{" "}
                    <span className="break-all">{question.customerId}</span>
                  </p>
                </div>

                {question.answer && (
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
                    <p className="text-xs font-semibold text-emerald-800">
                      Official answer · {question.answer.answeredByRole}
                    </p>
                    <p className="mt-2 whitespace-pre-wrap text-sm text-emerald-950">
                      {question.answer.answer}
                    </p>
                  </div>
                )}

                {question.moderationReason && (
                  <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                    Rejection reason: {question.moderationReason}
                  </p>
                )}

                {question.status !== "ANSWERED" &&
                  question.status !== "REJECTED" && (
                    <div className="space-y-2 border-t border-gray-100 pt-3">
                      <label className="block">
                        <span className="mb-1 block text-sm font-medium text-gray-700">
                          Write official answer
                        </span>
                        <textarea
                          rows={3}
                          value={drafts[question._id] || ""}
                          onChange={(event) =>
                            setDrafts((current) => ({
                              ...current,
                              [question._id]: event.target.value,
                            }))
                          }
                          placeholder="Write your answer to the customer..."
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
                        />
                      </label>

                      <button
                        type="button"
                        disabled={actionId !== null}
                        onClick={() => void handleAnswer(question)}
                        className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
                      >
                        {actionId === question._id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Send className="h-4 w-4" />
                        )}
                        Submit answer
                      </button>
                    </div>
                  )}

                {question.status === "PENDING" && (
                  <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                    <button
                      type="button"
                      disabled={actionId !== null}
                      onClick={() => void handleModeration(question, "APPROVED")}
                      className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={actionId !== null}
                      onClick={() => void handleModeration(question, "REJECTED")}
                      className="inline-flex items-center gap-2 rounded-lg bg-rose-600 px-3 py-2 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      <XCircle className="h-4 w-4" />
                      Reject
                    </button>
                  </div>
                )}
              </article>
            ))}
          </div>
        )}

        {!loading && pagination && pagination.totalPages > 1 && (
          <div className="flex flex-col gap-3 border-t border-gray-200 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">
              Page {pagination.page} of {pagination.totalPages} · {pagination.total} questions
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Previous
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((value) => value + 1)}
                className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:opacity-40"
              >
                Next <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
