"use client";

import { DataTable } from "@/components/tables";
import { useCallback, useEffect, useMemo, useState } from "react";
import apiClient from "@/services/api/client";
import {
  Gift,
  Users,
  Wallet,
  Coins,
  Search,
  RefreshCw,
  Loader2,
  CircleAlert,
  Eye,
  X,
  Clock,
} from "lucide-react";

type GiftCardStatus = "ACTIVE" | "INACTIVE" | "DEPLETED";

type GiftCard = {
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
};

type Pagination = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

type CustomerGroup = {
  key: string;
  name: string;
  email: string;
  cards: GiftCard[];
  totalInitial: number;
  totalRemaining: number;
  activeCards: number;
};

const statusStyles: Record<GiftCardStatus, string> = {
  ACTIVE: "bg-green-100 text-green-700 dark:bg-green-950/50 dark:text-green-300",
  INACTIVE: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  DEPLETED: "bg-amber-100 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300",
};

function money(amount: number, currency = "BDT") {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount || 0);
  } catch {
    return `${currency} ${Number(amount || 0).toFixed(2)}`;
  }
}

function date(value?: string | null) {
  if (!value) return "No expiry";
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime())
    ? "—"
    : parsed.toLocaleDateString();
}

function errorMessage(error: unknown) {
  const e = error as {
    response?: { data?: { message?: string } };
    message?: string;
  };

  return (
    e.response?.data?.message ||
    e.message ||
    "Unable to load customer gift cards."
  );
}

function groupCards(cards: GiftCard[]): CustomerGroup[] {
  const groups = new Map<string, CustomerGroup>();

  for (const card of cards) {
    const email = card.recipientEmail?.trim().toLowerCase() || "";
    const name = card.recipientName?.trim() || "";
    const key = email || (name ? `name:${name.toLowerCase()}` : "unassigned");

    let group = groups.get(key);

    if (!group) {
      group = {
        key,
        name: name || (email ? email.split("@")[0] : "Unassigned Customer"),
        email,
        cards: [],
        totalInitial: 0,
        totalRemaining: 0,
        activeCards: 0,
      };
      groups.set(key, group);
    }

    group.cards.push(card);
    group.totalInitial += card.initialBalance || 0;
    group.totalRemaining += card.balance || 0;

    if (card.status === "ACTIVE") {
      group.activeCards += 1;
    }
  }

  return [...groups.values()].sort(
    (a, b) => b.totalRemaining - a.totalRemaining,
  );
}

export default function CustomerGiftCardsPage() {
  const [cards, setCards] = useState<GiftCard[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1,
    limit: 100,
    total: 0,
    totalPages: 1,
  });

  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [selectedCard, setSelectedCard] = useState<GiftCard | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const loadCards = useCallback(async (manual = false) => {
    if (manual) setRefreshing(true);
    else setLoading(true);

    setError("");

    try {
      const response = await apiClient.get("/gift-cards", {
        params: {
          page,
          limit: 100,
          ...(search.trim() ? { search: search.trim() } : {}),
          ...(status ? { status } : {}),
        },
      });

      setCards(response.data.data || []);
      setPagination(
        response.data.pagination || {
          page,
          limit: 100,
          total: 0,
          totalPages: 1,
        },
      );
    } catch (err) {
      setCards([]);
      setError(errorMessage(err));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [page, search, status]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  const customers = useMemo(() => groupCards(cards), [cards]);

  const summary = useMemo(() => {
    return {
      customers: customers.filter((customer) => customer.key !== "unassigned").length,
      cards: pagination.total,
      remaining: cards.reduce((sum, card) => sum + card.balance, 0),
      initial: cards.reduce((sum, card) => sum + card.initialBalance, 0),
      active: cards.filter((card) => card.status === "ACTIVE").length,
    };
  }, [cards, customers, pagination.total]);

  async function showDetails(card: GiftCard) {
    setDetailsLoading(true);
    setError("");

    try {
      const response = await apiClient.get(`/gift-cards/${card._id}`);
      setSelectedCard(response.data.data);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setDetailsLoading(false);
    }
  }

  return (
    <main className="space-y-6 p-4 md:p-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
            <Gift size={25} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
              Customer Gift Cards
            </h1>
            <p className="mt-1 text-sm text-gray-500">
              Monitor customer ownership, balances and gift card status.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadCards(true)}
          disabled={loading || refreshing}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-200"
        >
          <RefreshCw size={16} className={refreshing ? "animate-spin" : ""} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
          <CircleAlert size={18} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          {
            label: "Customers",
            value: summary.customers,
            icon: Users,
            color: "text-blue-600 bg-blue-50 dark:bg-blue-950/40",
          },
          {
            label: "Gift Cards",
            value: summary.cards,
            icon: Gift,
            color: "text-violet-600 bg-violet-50 dark:bg-violet-950/40",
          },
          {
            label: "Remaining Balance",
            value: summary.remaining.toLocaleString(),
            icon: Wallet,
            color: "text-green-600 bg-green-50 dark:bg-green-950/40",
          },
          {
            label: "Active Cards",
            value: summary.active,
            icon: Coins,
            color: "text-amber-600 bg-amber-50 dark:bg-amber-950/40",
          },
        ].map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900"
            >
              <div className="flex items-center justify-between">
                <p className="text-sm text-gray-500">{item.label}</p>
                <div className={`rounded-xl p-2.5 ${item.color}`}>
                  <Icon size={20} />
                </div>
              </div>
              <p className="mt-4 text-2xl font-bold tabular-nums text-gray-900 dark:text-white">
                {loading ? "—" : item.value}
              </p>
            </div>
          );
        })}
      </section>

      <section className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="flex flex-col gap-3 border-b border-gray-100 p-5 dark:border-gray-800 md:flex-row">
          <div className="relative flex-1">
            <Search
              size={17}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search code, customer name or email..."
              className="w-full rounded-xl border border-gray-200 bg-gray-50 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-violet-500 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
          >
            <option value="">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
            <option value="DEPLETED">Depleted</option>
          </select>
        </div>

        <div className="border-b border-gray-100 px-5 py-3 dark:border-gray-800">
          <p className="text-xs text-gray-500">
            {pagination.total} gift cards · Customer balances are grouped using the recipient details recorded at issuance.
          </p>
        </div>

        {loading ? (
          <div className="py-16 text-center text-sm text-gray-500">
            <Loader2 size={24} className="mx-auto mb-3 animate-spin" />
            Loading customer gift cards...
          </div>
        ) : customers.length === 0 ? (
          <div className="py-16 text-center text-sm text-gray-500">
            No customer gift cards found.
          </div>
        ) : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {customers.map((customer) => (
              <div key={customer.key} className="p-5">
                <div className="flex flex-col justify-between gap-3 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-violet-100 font-bold text-violet-700 dark:bg-violet-950 dark:text-violet-300">
                      {(customer.name || "C").slice(0, 1).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-gray-900 dark:text-white">
                        {customer.name}
                      </p>
                      <p className="truncate text-xs text-gray-500">
                        {customer.email || "No recipient email recorded"}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {customer.cards.length} gift card(s)
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                    <div>
                      <p className="text-xs text-gray-500">Issued Value</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {money(customer.totalInitial, customer.cards[0]?.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Remaining</p>
                      <p className="mt-1 font-semibold text-green-700 dark:text-green-400">
                        {money(customer.totalRemaining, customer.cards[0]?.currency)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-gray-500">Active Cards</p>
                      <p className="mt-1 font-semibold text-gray-900 dark:text-white">
                        {customer.activeCards}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-4 overflow-x-auto rounded-xl border border-gray-100 dark:border-gray-800">
                  <DataTable
                    columns={[
                      {
                        key: "gift-card-code",
                        header: "Gift Card Code",
                        className:
                          "px-4 py-3 font-semibold text-gray-900 dark:text-white",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return <>{card.code}</>;
                        },
                      },
                      {
                        key: "initial",
                        header: "Initial",
                        className: "px-4 py-3",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return (
                            <>{money(card.initialBalance, card.currency)}</>
                          );
                        },
                      },
                      {
                        key: "remaining",
                        header: "Remaining",
                        className:
                          "px-4 py-3 font-semibold text-green-700 dark:text-green-400",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return <>{money(card.balance, card.currency)}</>;
                        },
                      },
                      {
                        key: "expiry",
                        header: "Expiry",
                        className: "px-4 py-3 text-gray-500",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return <>{date(card.expiresAt)}</>;
                        },
                      },
                      {
                        key: "status",
                        header: "Status",
                        className: "px-4 py-3",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return (
                            <>
                              <span
                                className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[card.status]}`}
                              >
                                {card.status}
                              </span>
                            </>
                          );
                        },
                      },
                      {
                        key: "details",
                        header: "Details",
                        className: "px-4 py-3",
                        headerClassName: "px-4 py-3",
                        cell: (card) => {
                          return (
                            <>
                              <button
                                type="button"
                                onClick={() => void showDetails(card)}
                                disabled={detailsLoading}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-semibold hover:bg-gray-50 disabled:opacity-50 dark:border-gray-700 dark:hover:bg-gray-800"
                              >
                                <Eye size={14} />
                                View
                              </button>
                            </>
                          );
                        },
                      },
                    ]}
                    data={customer.cards}
                    getRowKey={(row, index) =>
                      String(
                        (
                          row as {
                            _id?: unknown;
                            id?: unknown;
                            orderItemId?: unknown;
                          }
                        )._id ??
                          (
                            row as {
                              _id?: unknown;
                              id?: unknown;
                              orderItemId?: unknown;
                            }
                          ).id ??
                          (
                            row as {
                              _id?: unknown;
                              id?: unknown;
                              orderItemId?: unknown;
                            }
                          ).orderItemId ??
                          index,
                      )
                    }

                    emptyMessage="No records found."
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="flex items-center justify-between border-t border-gray-100 px-5 py-4 dark:border-gray-800">
          <p className="text-xs text-gray-500">
            Page {pagination.page} of {Math.max(1, pagination.totalPages)}
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((value) => Math.max(1, value - 1))}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((value) => value + 1)}
              className="rounded-lg border border-gray-200 px-3 py-2 text-xs disabled:opacity-40 dark:border-gray-700"
            >
              Next
            </button>
          </div>
        </div>
      </section>

      {selectedCard && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-100 p-5 dark:border-gray-800">
              <div>
                <h2 className="font-bold text-gray-900 dark:text-white">
                  Gift Card Details
                </h2>
                <p className="mt-1 text-xs text-gray-500">{selectedCard.code}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCard(null)}
                className="rounded-lg p-2 hover:bg-gray-100 dark:hover:bg-gray-800"
              >
                <X size={18} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 p-5">
              <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">Initial Balance</p>
                <p className="mt-2 font-bold text-gray-900 dark:text-white">
                  {money(selectedCard.initialBalance, selectedCard.currency)}
                </p>
              </div>
              <div className="rounded-xl bg-gray-50 p-4 dark:bg-gray-800">
                <p className="text-xs text-gray-500">Remaining Balance</p>
                <p className="mt-2 font-bold text-green-700 dark:text-green-400">
                  {money(selectedCard.balance, selectedCard.currency)}
                </p>
              </div>
            </div>

            <div className="space-y-4 px-5 pb-5 text-sm">
              <div>
                <p className="text-xs text-gray-500">Recipient</p>
                <p className="mt-1 font-medium text-gray-900 dark:text-white">
                  {selectedCard.recipientName || "Not recorded"}
                </p>
                <p className="text-gray-500">
                  {selectedCard.recipientEmail || "No email"}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Clock size={16} className="text-gray-400" />
                <span className="text-gray-500">Expiry:</span>
                <span className="font-medium text-gray-900 dark:text-white">
                  {date(selectedCard.expiresAt)}
                </span>
              </div>

              <div>
                <p className="text-xs text-gray-500">Status</p>
                <span className={`mt-1 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[selectedCard.status]}`}>
                  {selectedCard.status}
                </span>
              </div>

              <div>
                <p className="text-xs text-gray-500">Issued</p>
                <p className="mt-1 text-gray-900 dark:text-white">
                  {date(selectedCard.createdAt)}
                </p>
              </div>

              {selectedCard.note && (
                <div>
                  <p className="text-xs text-gray-500">Note</p>
                  <p className="mt-1 text-gray-700 dark:text-gray-300">
                    {selectedCard.note}
                  </p>
                </div>
              )}

              <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
                Redemption transaction history is not yet recorded by the current Gift Card backend.
              </p>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
