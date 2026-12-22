"use client";

import { useCallback, useEffect, useState } from "react";
import apiClient from "@/services/api/client";
import { DataTable } from "@/components/tables";

type GiftCardStatus = "ACTIVE" | "INACTIVE" | "DEPLETED";

interface GiftCard {
  _id: string;
  code: string;
  initialBalance: number;
  balance: number;
  currency: string;
  status: GiftCardStatus;
  expiresAt?: string | null;
  recipientEmail?: string;
  recipientName?: string;
  note?: string;
  createdAt: string;
  updatedAt: string;
}

interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

interface GiftCardResponse {
  success: boolean;
  data: GiftCard[];
  pagination: Pagination;
}

interface SingleGiftCardResponse {
  success: boolean;
  data: GiftCard;
}

const emptyForm = {
  initialBalance: "",
  currency: "BDT",
  expiresAt: "",
  recipientEmail: "",
  recipientName: "",
  note: "",
};

const statusStyles: Record<GiftCardStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700",
  INACTIVE: "bg-gray-100 text-gray-700",
  DEPLETED: "bg-amber-100 text-amber-700",
};

function formatMoney(amount: number, currency: string) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency || "BDT",
    maximumFractionDigits: 2,
  }).format(amount);
}

function formatDate(value?: string | null) {
  if (!value) return "No expiry";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = error.response as {
      data?: { message?: string };
    };
    return response.data?.message || "Request failed.";
  }

  return error instanceof Error ? error.message : "Something went wrong.";
}

export default function GiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 1,
  });

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [showCreate, setShowCreate] = useState(false);
  const [selectedCard, setSelectedCard] = useState<GiftCard | null>(null);
  const [form, setForm] = useState(emptyForm);

  const loadGiftCards = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const response = await apiClient.get<GiftCardResponse>("/gift-cards", {
        params: {
          page,
          limit: 20,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(statusFilter ? { status: statusFilter } : {}),
        },
      });

      setCards(response.data.data || []);
      setPagination(
        response.data.pagination || {
          page,
          limit: 20,
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      setError(getErrorMessage(err));
      setCards([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter]);

  useEffect(() => {
    void loadGiftCards();
  }, [loadGiftCards]);

  const activeCount = cards.filter((card) => card.status === "ACTIVE").length;
  const inactiveCount = cards.filter(
    (card) => card.status === "INACTIVE",
  ).length;
  const depletedCount = cards.filter(
    (card) => card.status === "DEPLETED",
  ).length;

  const totalRemaining = cards.reduce(
    (sum, card) => sum + (card.balance || 0),
    0,
  );

  function updateForm(field: keyof typeof emptyForm, value: string) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function createGiftCard(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError("");
    setSuccess("");

    const balance = Number(form.initialBalance);

    if (!Number.isFinite(balance) || balance <= 0) {
      setError("Enter a valid gift card balance.");
      setSaving(false);
      return;
    }

    try {
      const payload = {
        initialBalance: balance,
        currency: form.currency.trim().toUpperCase(),
        ...(form.expiresAt
          ? { expiresAt: new Date(form.expiresAt).toISOString() }
          : {}),
        ...(form.recipientEmail.trim()
          ? { recipientEmail: form.recipientEmail.trim() }
          : {}),
        ...(form.recipientName.trim()
          ? { recipientName: form.recipientName.trim() }
          : {}),
        ...(form.note.trim() ? { note: form.note.trim() } : {}),
      };

      const response = await apiClient.post<SingleGiftCardResponse>(
        "/gift-cards",
        payload,
      );

      const created = response.data.data;

      setShowCreate(false);
      setForm(emptyForm);
      setPage(1);
      setSuccess(
        created?.code
          ? `Gift card created. Code: ${created.code}`
          : "Gift card created successfully.",
      );

      await loadGiftCards();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  async function viewDetails(cardId: string) {
    setError("");

    try {
      const response = await apiClient.get<SingleGiftCardResponse>(
        `/gift-cards/${cardId}`,
      );
      setSelectedCard(response.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function updateStatus(card: GiftCard, status: "ACTIVE" | "INACTIVE") {
    const action = status === "ACTIVE" ? "activate" : "deactivate";

    if (!window.confirm(`Are you sure you want to ${action} this gift card?`)) {
      return;
    }

    setError("");
    setSuccess("");

    try {
      await apiClient.patch(`/gift-cards/${card._id}/status`, { status });

      setSuccess(`Gift card ${action}d successfully.`);

      if (selectedCard?._id === card._id) {
        setSelectedCard({ ...selectedCard, status });
      }

      await loadGiftCards();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function closeCreateModal() {
    if (saving) return;
    setShowCreate(false);
    setForm(emptyForm);
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Gift Cards</h1>
          <p className="mt-1 text-sm text-gray-500">
            Create and manage customer gift cards and balances.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setError("");
            setSuccess("");
            setShowCreate(true);
          }}
          className="rounded-lg bg-black px-5 py-2.5 text-sm font-semibold text-white hover:bg-gray-800"
        >
          + Create Gift Card
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {success && (
        <div className="break-words rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-700">
          {success}
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Loaded Gift Cards</p>
          <p className="mt-2 text-2xl font-bold">{pagination.total}</p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Active on This Page</p>
          <p className="mt-2 text-2xl font-bold text-green-600">
            {activeCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">Inactive / Depleted</p>
          <p className="mt-2 text-2xl font-bold">
            {inactiveCount + depletedCount}
          </p>
        </div>

        <div className="rounded-xl border bg-white p-5">
          <p className="text-sm text-gray-500">
            Remaining Balance on This Page
          </p>
          <p className="mt-2 text-2xl font-bold">
            {formatMoney(totalRemaining, cards[0]?.currency || "BDT")}
          </p>
        </div>
      </section>

      <section className="rounded-xl border bg-white">
        <div className="flex flex-col gap-3 border-b p-4 md:flex-row">
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="Search code, recipient name or email..."
            className="min-w-0 flex-1 rounded-lg border px-3 py-2 text-sm outline-none focus:border-gray-500"
          />

          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border px-3 py-2 text-sm"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DEPLETED">Depleted</option>
          </select>

          <button
            type="button"
            onClick={() => void loadGiftCards()}
            className="rounded-lg border px-4 py-2 text-sm font-medium hover:bg-gray-50"
          >
            Refresh
          </button>
        </div>

        <DataTable
          data={cards}
          loading={loading}
          getRowKey={(card, index) =>
            String(
              ("_id" in card ? card._id : undefined) ??
                ("id" in card ? card.id : undefined) ??
                index,
            )
          }
          emptyMessage="No gift cards found."
          columns={[
            {
              key: "card",
              header: "Gift Card",
              cell: (card) => (
                <div>
                  <p className="font-semibold text-gray-900">{card.code}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    ID: {card._id.slice(-8)}
                  </p>
                </div>
              ),
            },
            {
              key: "recipient",
              header: "Recipient",
              cell: (card) => (
                <div>
                  <p>{card.recipientName || "—"}</p>
                  <p className="mt-1 text-xs text-gray-500">
                    {card.recipientEmail || "No email"}
                  </p>
                </div>
              ),
            },
            {
              key: "initial-balance",
              header: "Initial Balance",
              cell: (card) => (
                <span className="font-medium">
                  {formatMoney(card.initialBalance, card.currency)}
                </span>
              ),
            },
            {
              key: "remaining",
              header: "Remaining",
              cell: (card) => (
                <span className="font-semibold">
                  {formatMoney(card.balance, card.currency)}
                </span>
              ),
            },
            {
              key: "expiry",
              header: "Expiry",
              cell: (card) => formatDate(card.expiresAt),
            },
            {
              key: "status",
              header: "Status",
              cell: (card) => (
                <span>
                  <span
                    className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[card.status]}`}
                  >
                    {card.status}
                  </span>
                </span>
              ),
            },
            {
              key: "created",
              header: "Created",
              cell: (card) => formatDate(card.createdAt),
            },
            {
              key: "actions",
              header: "Actions",
              cell: (card) => (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void viewDetails(card._id)}
                    className="rounded-md border px-3 py-1.5 text-xs hover:bg-gray-100"
                  >
                    View
                  </button>

                  {card.status !== "DEPLETED" && (
                    <button
                      type="button"
                      onClick={() =>
                        void updateStatus(
                          card,
                          card.status === "ACTIVE" ? "INACTIVE" : "ACTIVE",
                        )
                      }
                      className="rounded-md border px-3 py-1.5 text-xs hover:bg-gray-100"
                    >
                      {card.status === "ACTIVE" ? "Deactivate" : "Activate"}
                    </button>
                  )}
                </div>
              ),
            },
          ]}
        />

        <div className="flex flex-col justify-between gap-3 border-t p-4 sm:flex-row sm:items-center">
          <p className="text-sm text-gray-500">
            Page {pagination.page} of {Math.max(pagination.totalPages, 1)} ·{" "}
            {pagination.total} total records
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((current) => current + 1)}
              className="rounded-lg border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-xl max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-lg font-bold">Create Gift Card</h2>
                <p className="mt-1 text-sm text-gray-500">
                  A unique gift card code will be generated automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCreateModal}
                className="rounded-md px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <form onSubmit={createGiftCard} className="space-y-4 p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Initial Balance *
                  <input
                    required
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={form.initialBalance}
                    onChange={(event) =>
                      updateForm("initialBalance", event.target.value)
                    }
                    placeholder="100"
                    className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Currency *
                  <input
                    required
                    minLength={3}
                    maxLength={3}
                    value={form.currency}
                    onChange={(event) =>
                      updateForm("currency", event.target.value.toUpperCase())
                    }
                    placeholder="BDT"
                    className="mt-1 w-full rounded-lg border px-3 py-2 font-normal uppercase"
                  />
                </label>
              </div>

              <label className="block text-sm font-medium">
                Expiry Date
                <input
                  type="datetime-local"
                  value={form.expiresAt}
                  onChange={(event) =>
                    updateForm("expiresAt", event.target.value)
                  }
                  min={new Date().toISOString().slice(0, 16)}
                  className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
                />
              </label>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-sm font-medium">
                  Recipient Name
                  <input
                    value={form.recipientName}
                    onChange={(event) =>
                      updateForm("recipientName", event.target.value)
                    }
                    maxLength={120}
                    placeholder="Customer name"
                    className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
                  />
                </label>

                <label className="block text-sm font-medium">
                  Recipient Email
                  <input
                    type="email"
                    value={form.recipientEmail}
                    onChange={(event) =>
                      updateForm("recipientEmail", event.target.value)
                    }
                    placeholder="customer@example.com"
                    className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
                  />
                </label>
              </div>

              <label className="block text-sm font-medium">
                Internal Note
                <textarea
                  value={form.note}
                  onChange={(event) => updateForm("note", event.target.value)}
                  maxLength={500}
                  rows={3}
                  placeholder="Optional note..."
                  className="mt-1 w-full rounded-lg border px-3 py-2 font-normal"
                />
              </label>

              <div className="flex justify-end gap-3 border-t pt-4">
                <button
                  type="button"
                  disabled={saving}
                  onClick={closeCreateModal}
                  className="rounded-lg border px-4 py-2 text-sm font-medium disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-black px-5 py-2 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {saving ? "Creating..." : "Create Gift Card"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/50 p-4">
          <div className="my-auto w-full max-w-lg max-h-[calc(100dvh-2rem)] overflow-y-auto overscroll-contain rounded-xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b p-5">
              <h2 className="text-lg font-bold">Gift Card Details</h2>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="rounded-md px-3 py-1 text-xl text-gray-500 hover:bg-gray-100"
                aria-label="Close"
              >
                ×
              </button>
            </div>

            <div className="space-y-4 p-5">
              <div className="rounded-lg bg-gray-50 p-4">
                <p className="text-xs text-gray-500">Gift Card Code</p>
                <p className="mt-1 break-all text-lg font-bold tracking-wide">
                  {selectedCard.code}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-gray-500">Initial Balance</p>
                  <p className="mt-1 font-semibold">
                    {formatMoney(
                      selectedCard.initialBalance,
                      selectedCard.currency,
                    )}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Remaining Balance</p>
                  <p className="mt-1 font-semibold">
                    {formatMoney(selectedCard.balance, selectedCard.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Status</p>
                  <p className="mt-1 font-semibold">{selectedCard.status}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Currency</p>
                  <p className="mt-1 font-semibold">{selectedCard.currency}</p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Recipient</p>
                  <p className="mt-1 font-medium">
                    {selectedCard.recipientName || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Recipient Email</p>
                  <p className="mt-1 break-all font-medium">
                    {selectedCard.recipientEmail || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Expiry</p>
                  <p className="mt-1 font-medium">
                    {formatDate(selectedCard.expiresAt)}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Created</p>
                  <p className="mt-1 font-medium">
                    {formatDate(selectedCard.createdAt)}
                  </p>
                </div>
              </div>

              {selectedCard.note && (
                <div>
                  <p className="text-xs text-gray-500">Note</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm">
                    {selectedCard.note}
                  </p>
                </div>
              )}

              <div className="flex justify-end border-t pt-4">
                <button
                  type="button"
                  onClick={() => setSelectedCard(null)}
                  className="rounded-lg border px-4 py-2 text-sm font-medium"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
