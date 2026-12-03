
"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Activity,
  ArrowDownCircle,
  ArrowUpCircle,
  BookOpen,
  CheckCircle2,
  Download,
  FileBarChart,
  Loader2,
  Plus,
  RefreshCw,
  Wallet,
} from "lucide-react";

import { accountingApi } from "@/services/api/accounting.api";
import { DataTable, type DataTableColumn } from "@/components/tables";

import type {
  AccountingRecord,
  AccountType,
  ChartAccount,
  FinancialReport,
  JournalEntry,
  JournalStatus,
  RecordStatus,
  RecordType,
} from "./accounting.types";

type Section =
  | "dashboard"
  | "accounts"
  | "journal"
  | "ledger"
  | "income"
  | "expenses"
  | "assets"
  | "liabilities"
  | "profit-loss"
  | "balance-sheet"
  | "cash-flow"
  | "reports";

const accountTypes: AccountType[] = [
  "ASSET",
  "LIABILITY",
  "EQUITY",
  "REVENUE",
  "EXPENSE",
];

const recordConfig: Record<
  "income" | "expenses" | "assets" | "liabilities",
  { type: RecordType; title: string }
> = {
  income: { type: "INCOME", title: "Income" },
  expenses: { type: "EXPENSE", title: "Expenses" },
  assets: { type: "ASSET", title: "Assets" },
  liabilities: { type: "LIABILITY", title: "Liabilities" },
};

const inputClass =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-blue-500 dark:border-gray-700 dark:bg-gray-900 dark:text-white";

const buttonClass =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:opacity-90 disabled:opacity-50";

function money(value: number, currency = "BDT") {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(value || 0);
  } catch {
    return `${currency} ${(value || 0).toFixed(2)}`;
  }
}

function dateInput(value: Date) {
  return new Date(value.getTime() - value.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

function exportCsv(filename: string, headers: string[], rows: unknown[][]) {
  const escape = (value: unknown) =>
    `"${String(value ?? "").replaceAll('"', '""')}"`;

  const csv = [headers, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");

  const blob = new Blob(["\uFEFF" + csv], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function Card({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail?: string;
}) {
  return (
    <div className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm transition-colors hover:border-primary/25">
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold tabular-nums text-foreground">{value}</p>
      {detail && <p className="mt-1 text-xs text-muted-foreground">{detail}</p>}
    </div>
  );
}

function ErrorMessage({ children }: { children: string }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700"
    >
      {children}
    </div>
  );
}

function Loading() {
  return (
    <div className="flex items-center justify-center gap-2 p-12 text-sm text-gray-500">
      <Loader2 className="animate-spin" size={18} />
      Loading accounting data...
    </div>
  );
}

function Empty({ children }: { children: string }) {
  return (
    <p className="p-8 text-center text-sm text-gray-500">{children}</p>
  );
}

function Table<T>({
  columns,
  data,
  getRowKey,
  emptyMessage,
}: {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowKey: (row: T, index: number) => string;
  emptyMessage: string;
}) {
  return (
    <DataTable
      columns={columns}
      data={data}
      getRowKey={getRowKey}
      emptyMessage={emptyMessage}
      defaultDensity="compact"
    />
  );
}

export default function AccountingWorkspace({
  section,
}: {
  section: Section;
}) {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [accounts, setAccounts] = useState<ChartAccount[]>([]);
  const [journals, setJournals] = useState<JournalEntry[]>([]);
  const [records, setRecords] = useState<AccountingRecord[]>([]);
  const [report, setReport] = useState<FinancialReport | null>(null);

  const [recordStatus, setRecordStatus] = useState<RecordStatus | "">("");
  const [journalStatus, setJournalStatus] = useState<JournalStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [currency, setCurrency] = useState("BDT");
  const [search, setSearch] = useState("");
  const [accountId, setAccountId] = useState("");
  const [showForm, setShowForm] = useState(false);

  const [accountForm, setAccountForm] = useState({
    code: "",
    name: "",
    type: "ASSET" as AccountType,
    description: "",
    parentId: "",
    isCashAccount: false,
  });

  const [recordForm, setRecordForm] = useState({
    name: "",
    description: "",
    amount: "",
    currency: "BDT",
    occurredAt: dateInput(new Date()),
    category: "",
    accountId: "",
    reference: "",
  });

  const [journalForm, setJournalForm] = useState({
    entryDate: dateInput(new Date()),
    description: "",
    currency: "BDT",
    referenceType: "",
    referenceId: "",
    debitAccountId: "",
    creditAccountId: "",
    amount: "",
  });

  const [ledger, setLedger] = useState<Awaited<
    ReturnType<typeof accountingApi.getLedger>
  > | null>(null);

  const load = useCallback(async () => {
    if (from && to && from > to) {
      setError("Start date cannot be later than end date.");
      setLoading(false);
      return;
    }

    setLoading(true);
    setError("");
    setNotice("");

    try {
      if (section === "accounts") {
        const result = await accountingApi.listAccounts({
          search: search || undefined,
        });
        setAccounts(result);
      } else if (section === "journal") {
        const result = await accountingApi.listJournals({
          status: journalStatus || undefined,
          from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
          to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
          page: 1,
          limit: 100,
        });
        setJournals(result.items ?? []);
      } else if (
        section === "income" ||
        section === "expenses" ||
        section === "assets" ||
        section === "liabilities"
      ) {
        const type = recordConfig[section].type;
        const result = await accountingApi.listRecords(type, {
          status: recordStatus || undefined,
          from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
          to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
          page: 1,
          limit: 100,
        });
        setRecords(result.items ?? []);
      } else if (section === "ledger") {
        const availableAccounts = await accountingApi.listAccounts({
          isActive: true,
        });
        setAccounts(availableAccounts);
        if (accountId) {
          const result = await accountingApi.getLedger({
            accountId,
            from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
            to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
            page: 1,
            limit: 100,
          });
          setLedger(result);
        } else {
          setLedger(null);
        }
      } else if (
        section === "profit-loss" ||
        section === "balance-sheet" ||
        section === "cash-flow"
      ) {
        const result = await accountingApi.getReport(section, {
          from: from ? new Date(`${from}T00:00:00`).toISOString() : undefined,
          to: to ? new Date(`${to}T23:59:59.999`).toISOString() : undefined,
          currency: currency || undefined,
        });
        setReport(result);
      } else if (section === "reports") {
        const [pl, bs, cf] = await Promise.all([
          accountingApi.getReport("profit-loss", { from: undefined, to: undefined }),
          accountingApi.getReport("balance-sheet", {}),
          accountingApi.getReport("cash-flow", {}),
        ]);
        setReport({
          report: "PROFIT_LOSS",
          reports: [
            ...pl.reports,
            ...bs.reports,
            ...cf.reports,
          ],
        });
      } else {
        const [accountResult, journalResult] = await Promise.all([
          accountingApi.listAccounts(),
          accountingApi.listJournals({ page: 1, limit: 100 }),
        ]);
        setAccounts(accountResult);
        setJournals(journalResult.items ?? []);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to load accounting data.",
      );
    } finally {
      setLoading(false);
    }
  }, [
    section,
    search,
    journalStatus,
    recordStatus,
    from,
    to,
    currency,
    accountId,
  ]);

  useEffect(() => {
    void load();
  }, [load]);

  const activeAccounts = useMemo(
    () => accounts.filter((account) => account.isActive),
    [accounts],
  );

  const title =
    section === "dashboard"
      ? "Accounting Dashboard"
      : section === "accounts"
        ? "Chart of Accounts"
        : section === "journal"
          ? "Journal"
          : section === "ledger"
            ? "General Ledger"
            : section === "reports"
              ? "Accounting Reports"
              : section === "profit-loss"
                ? "Profit & Loss"
                : section === "balance-sheet"
                  ? "Balance Sheet"
                  : section === "cash-flow"
                    ? "Cash Flow"
                    : recordConfig[section].title;

  async function handleCreateAccount(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await accountingApi.createAccount({
        code: accountForm.code.trim(),
        name: accountForm.name.trim(),
        type: accountForm.type,
        description: accountForm.description || undefined,
        parentId: accountForm.parentId || undefined,
        isCashAccount: accountForm.isCashAccount,
      });
      setAccountForm({
        code: "",
        name: "",
        type: "ASSET",
        description: "",
        parentId: "",
        isCashAccount: false,
      });
      setShowForm(false);
      setNotice("Chart account created successfully.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Account creation failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateRecord(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setError("");
    setNotice("");

    try {
      await accountingApi.createRecord(recordConfig[section as keyof typeof recordConfig].type, {
        name: recordForm.name.trim(),
        description: recordForm.description || undefined,
        amount: Number(recordForm.amount),
        currency: recordForm.currency.toUpperCase(),
        occurredAt: new Date(`${recordForm.occurredAt}T12:00:00`).toISOString(),
        category: recordForm.category || undefined,
        accountId: recordForm.accountId || undefined,
        reference: recordForm.reference || undefined,
      });
      setRecordForm({
        name: "",
        description: "",
        amount: "",
        currency: "BDT",
        occurredAt: dateInput(new Date()),
        category: "",
        accountId: "",
        reference: "",
      });
      setShowForm(false);
      setNotice("Accounting record saved as draft.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Record creation failed.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateJournal(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    const amount = Number(journalForm.amount);
    if (
      !journalForm.debitAccountId ||
      !journalForm.creditAccountId ||
      journalForm.debitAccountId === journalForm.creditAccountId ||
      !Number.isFinite(amount) ||
      amount <= 0
    ) {
      setError("Select two different accounts and enter a valid amount.");
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      await accountingApi.createJournal({
        entryDate: new Date(`${journalForm.entryDate}T12:00:00`).toISOString(),
        description: journalForm.description.trim(),
        currency: journalForm.currency.toUpperCase(),
        referenceType: journalForm.referenceType || undefined,
        referenceId: journalForm.referenceId || undefined,
        lines: [
          {
            accountId: journalForm.debitAccountId,
            debit: amount,
            credit: 0,
          },
          {
            accountId: journalForm.creditAccountId,
            debit: 0,
            credit: amount,
          },
        ],
      });
      setShowForm(false);
      setJournalForm({
        entryDate: dateInput(new Date()),
        description: "",
        currency: "BDT",
        referenceType: "",
        referenceId: "",
        debitAccountId: "",
        creditAccountId: "",
        amount: "",
      });
      setNotice("Journal draft created. Post it after reviewing.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Journal creation failed.");
    } finally {
      setSaving(false);
    }
  }

  async function updateRecordStatus(
    id: string,
    action: "approve" | "reject" | "delete",
  ) {
    if (
      action === "delete" &&
      !window.confirm("Delete this draft accounting record?")
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (action === "approve") await accountingApi.approveRecord(id);
      if (action === "reject") await accountingApi.rejectRecord(id);
      if (action === "delete") await accountingApi.deleteRecord(id);
      setNotice(`Record ${action} completed.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Record action failed.");
    } finally {
      setSaving(false);
    }
  }

  async function updateJournal(
    id: string,
    action: "post" | "reverse",
  ) {
    if (
      action === "reverse" &&
      !window.confirm("Create a reversal journal for this entry?")
    ) {
      return;
    }

    setSaving(true);
    setError("");
    setNotice("");

    try {
      if (action === "post") await accountingApi.postJournal(id);
      else await accountingApi.reverseJournal(id);
      setNotice(action === "post" ? "Journal posted." : "Reversal journal created.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Journal action failed.");
    } finally {
      setSaving(false);
    }
  }

  function exportRecords() {
    if (section === "accounts") {
      exportCsv(
        "noptrix-chart-of-accounts.csv",
        ["Code", "Name", "Type", "Cash Account", "Active"],
        accounts.map((a) => [a.code, a.name, a.type, a.isCashAccount, a.isActive]),
      );
    } else if (section === "journal") {
      exportCsv(
        "noptrix-journal.csv",
        ["Entry", "Date", "Description", "Currency", "Debit", "Credit", "Status"],
        journals.map((j) => [
          j.entryNumber,
          j.entryDate,
          j.description,
          j.currency,
          j.totalDebit,
          j.totalCredit,
          j.status,
        ]),
      );
    } else if (section in recordConfig) {
      exportCsv(
        `noptrix-${section}.csv`,
        ["Name", "Amount", "Currency", "Date", "Category", "Reference", "Status"],
        records.map((r) => [
          r.name,
          r.amount,
          r.currency,
          r.occurredAt,
          r.category,
          r.reference,
          r.status,
        ]),
      );
    } else if (ledger) {
      exportCsv(
        "noptrix-general-ledger.csv",
        ["Entry", "Date", "Description", "Debit", "Credit", "Movement", "Running Balance"],
        ledger.items.map((r) => [
          r.entryNumber,
          r.entryDate,
          r.description,
          r.debit,
          r.credit,
          r.movement,
          r.runningBalance,
        ]),
      );
    }
  }

  return (
    <main className="mx-auto w-full max-w-[1500px] space-y-6 p-4 sm:p-6 lg:p-8">
      <header className="flex flex-col gap-4 rounded-2xl border border-border bg-gradient-to-r from-card to-primary/[0.035] p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <FileBarChart className="h-5 w-5" />
          </span>
          <div>
            <p className="mb-1 text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
              Finance / Accounting
            </p>
            <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">{title}</h1>
            <p className="mt-1 text-sm text-muted-foreground">
              NOPTRIX financial accounting and bookkeeping workspace.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {["accounts", "journal", "income", "expenses", "assets", "liabilities"].includes(section) && (
            <button
              type="button"
              onClick={() => setShowForm((value) => !value)}
              className={buttonClass}
            >
              <Plus size={16} />
              Add New
            </button>
          )}
          <button
            type="button"
            onClick={exportRecords}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
          >
            <Download size={16} />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-border bg-background px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted disabled:opacity-50"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </header>

      {error && <ErrorMessage>{error}</ErrorMessage>}
      {notice && (
        <div className="rounded-lg border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">
          {notice}
        </div>
      )}

      {section === "dashboard" && (
        <section className="space-y-5">
          {loading ? <Loading /> : (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <Card label="Chart Accounts" value={accounts.length.toLocaleString()} />
                <Card label="Active Accounts" value={accounts.filter((a) => a.isActive).length.toLocaleString()} />
                <Card label="Journal Entries (latest 100)" value={journals.length.toLocaleString()} />
                <Card label="Draft Journals" value={journals.filter((j) => j.status === "DRAFT").length.toLocaleString()} />
              </div>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {accountTypes.map((type) => (
                  <Card
                    key={type}
                    label={`${type} Accounts`}
                    value={accounts.filter((a) => a.type === type).length.toLocaleString()}
                  />
                ))}
              </div>

              <div className="rounded-xl border p-4 dark:border-gray-800">
                <h2 className="mb-3 font-semibold">Recent Journal Entries</h2>
                {journals.length === 0 ? <Empty>No journal entries found.</Empty> : (
                  <Table
                    data={journals.slice(0, 10)}
                    getRowKey={(journal) => journal._id}
                    emptyMessage="No journal entries found."
                    columns={[
                      { key: "entry", header: "Entry", cell: (journal) => journal.entryNumber },
                      { key: "date", header: "Date", cell: (journal) => new Date(journal.entryDate).toLocaleDateString() },
                      { key: "description", header: "Description", cell: (journal) => journal.description },
                      { key: "debit", header: "Debit", cell: (journal) => money(journal.totalDebit, journal.currency) },
                      { key: "credit", header: "Credit", cell: (journal) => money(journal.totalCredit, journal.currency) },
                      { key: "status", header: "Status", cell: (journal) => journal.status },
                    ]}
                  />
                )}
              </div>
            </>
          )}
        </section>
      )}

      {section === "accounts" && showForm && (
        <form
          onSubmit={handleCreateAccount}
          className="grid gap-3 rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900 md:grid-cols-2"
        >
          <h2 className="font-semibold md:col-span-2">Create Chart Account</h2>
          <label className="space-y-1 text-sm">
            Account code
            <input required maxLength={30} className={inputClass} value={accountForm.code}
              onChange={(e) => setAccountForm({ ...accountForm, code: e.target.value.toUpperCase() })} />
          </label>
          <label className="space-y-1 text-sm">
            Account name
            <input required minLength={2} className={inputClass} value={accountForm.name}
              onChange={(e) => setAccountForm({ ...accountForm, name: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm">
            Account type
            <select className={inputClass} value={accountForm.type}
              onChange={(e) => setAccountForm({ ...accountForm, type: e.target.value as AccountType })}>
              {accountTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">
            Parent account
            <select className={inputClass} value={accountForm.parentId}
              onChange={(e) => setAccountForm({ ...accountForm, parentId: e.target.value })}>
              <option value="">No parent</option>
              {accounts.filter((a) => a.type === accountForm.type && a.isActive).map((a) =>
                <option key={a._id} value={a._id}>{a.code} — {a.name}</option>
              )}
            </select>
          </label>
          <label className="space-y-1 text-sm md:col-span-2">
            Description
            <textarea className={inputClass} value={accountForm.description}
              onChange={(e) => setAccountForm({ ...accountForm, description: e.target.value })} />
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="checkbox" checked={accountForm.isCashAccount}
              onChange={(e) => setAccountForm({ ...accountForm, isCashAccount: e.target.checked })} />
            This is a cash / bank account
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button disabled={saving} className={buttonClass}>{saving ? "Saving..." : "Create Account"}</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
          </div>
        </form>
      )}

      {section === "accounts" && (
        <section className="space-y-3">
          <input
            className={inputClass}
            placeholder="Search account code or name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {loading ? <Loading /> : accounts.length === 0 ? <Empty>No chart accounts found.</Empty> : (
            <Table
              data={accounts}
              getRowKey={(account) => account._id}
              emptyMessage="No chart accounts found."
              columns={[
                { key: "code", header: "Code", cell: (account) => account.code },
                { key: "name", header: "Account Name", cell: (account) => account.name },
                { key: "type", header: "Type", cell: (account) => account.type },
                { key: "cash", header: "Cash Account", cell: (account) => account.isCashAccount ? "Yes" : "No" },
                { key: "status", header: "Status", cell: (account) => account.isActive ? "Active" : "Inactive" },
                {
                  key: "action",
                  header: "Action",
                  cell: (account) =>
                    !account.isSystem ? (
                      <button
                        type="button"
                        disabled={saving}
                        className="rounded-lg border px-3 py-1 text-xs"
                        onClick={async () => {
                          setSaving(true);
                          try {
                            await accountingApi.updateAccount(account._id, { isActive: !account.isActive });
                            await load();
                          } catch (err) {
                            setError(err instanceof Error ? err.message : "Account update failed.");
                          } finally {
                            setSaving(false);
                          }
                        }}
                      >
                        {account.isActive ? "Deactivate" : "Activate"}
                      </button>
                    ) : (
                      <span className="text-xs text-gray-500">System</span>
                    ),
                },
              ]}
            />
          )}
        </section>
      )}

      {section === "journal" && showForm && (
        <form onSubmit={handleCreateJournal}
          className="grid gap-3 rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900 md:grid-cols-2">
          <h2 className="font-semibold md:col-span-2">Create Journal Draft</h2>
          <label className="space-y-1 text-sm">Entry date
            <input type="date" required className={inputClass} value={journalForm.entryDate}
              onChange={(e) => setJournalForm({ ...journalForm, entryDate: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm">Currency
            <input required maxLength={3} className={inputClass} value={journalForm.currency}
              onChange={(e) => setJournalForm({ ...journalForm, currency: e.target.value.toUpperCase() })} />
          </label>
          <label className="space-y-1 text-sm md:col-span-2">Description
            <input required minLength={2} className={inputClass} value={journalForm.description}
              onChange={(e) => setJournalForm({ ...journalForm, description: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm">Debit account
            <select required className={inputClass} value={journalForm.debitAccountId}
              onChange={(e) => setJournalForm({ ...journalForm, debitAccountId: e.target.value })}>
              <option value="">Select account</option>
              {activeAccounts.map((a) => <option key={a._id} value={a._id}>{a.code} — {a.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">Credit account
            <select required className={inputClass} value={journalForm.creditAccountId}
              onChange={(e) => setJournalForm({ ...journalForm, creditAccountId: e.target.value })}>
              <option value="">Select account</option>
              {activeAccounts.map((a) => <option key={a._id} value={a._id}>{a.code} — {a.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 text-sm">Amount
            <input required type="number" min="0.01" step="0.01" className={inputClass} value={journalForm.amount}
              onChange={(e) => setJournalForm({ ...journalForm, amount: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm">Reference type
            <input className={inputClass} value={journalForm.referenceType}
              onChange={(e) => setJournalForm({ ...journalForm, referenceType: e.target.value })} />
          </label>
          <label className="space-y-1 text-sm">Reference ID
            <input className={inputClass} value={journalForm.referenceId}
              onChange={(e) => setJournalForm({ ...journalForm, referenceId: e.target.value })} />
          </label>
          <div className="flex gap-2 md:col-span-2">
            <button disabled={saving} className={buttonClass}>{saving ? "Saving..." : "Save Draft"}</button>
            <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
          </div>
        </form>
      )}

      {section === "journal" && (
        <section className="space-y-3">
          <div className="grid gap-3 rounded-xl border p-4 dark:border-gray-800 md:grid-cols-4">
            <label className="space-y-1 text-sm">Status
              <select className={inputClass} value={journalStatus}
                onChange={(e) => setJournalStatus(e.target.value as JournalStatus | "")}>
                <option value="">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="POSTED">Posted</option>
                <option value="REVERSED">Reversed</option>
              </select>
            </label>
            <label className="space-y-1 text-sm">From
              <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">To
              <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          {loading ? <Loading /> : journals.length === 0 ? <Empty>No journal entries found.</Empty> : (
            <Table
              data={journals}
              getRowKey={(journal) => journal._id}
              emptyMessage="No journal entries found."
              columns={[
                { key: "number", header: "Entry No.", cell: (journal) => journal.entryNumber },
                { key: "date", header: "Date", cell: (journal) => new Date(journal.entryDate).toLocaleDateString() },
                { key: "description", header: "Description", cell: (journal) => journal.description },
                { key: "currency", header: "Currency", cell: (journal) => journal.currency },
                { key: "debit", header: "Debit", cell: (journal) => money(journal.totalDebit, journal.currency) },
                { key: "credit", header: "Credit", cell: (journal) => money(journal.totalCredit, journal.currency) },
                { key: "status", header: "Status", cell: (journal) => journal.status },
                {
                  key: "actions",
                  header: "Actions",
                  cell: (journal) => (
                    <div className="flex gap-2">
                      {journal.status === "DRAFT" && (
                        <button disabled={saving} onClick={() => void updateJournal(journal._id, "post")}
                          className="rounded-lg bg-emerald-700 px-3 py-1 text-xs text-white">Post</button>
                      )}
                      {journal.status === "POSTED" && (
                        <button disabled={saving} onClick={() => void updateJournal(journal._id, "reverse")}
                          className="rounded-lg border px-3 py-1 text-xs">Reverse</button>
                      )}
                    </div>
                  ),
                },
              ]}
            />
          )}
        </section>
      )}

      {section === "ledger" && (
        <section className="space-y-4">
          <div className="grid gap-3 rounded-xl border p-4 dark:border-gray-800 md:grid-cols-4">
            <label className="space-y-1 text-sm md:col-span-2">Account
              <select className={inputClass} value={accountId} onChange={(e) => setAccountId(e.target.value)}>
                <option value="">Select account</option>
                {accounts.map((a) => <option key={a._id} value={a._id}>{a.code} — {a.name}</option>)}
              </select>
            </label>
            <label className="space-y-1 text-sm">From
              <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">To
              <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
            <button type="button" className={buttonClass} onClick={() => void load()}>Load Ledger</button>
          </div>
          {loading ? <Loading /> : !ledger ? <Empty>Select an account to view its general ledger.</Empty> : (
            <>
              <div className="grid gap-3 sm:grid-cols-3">
                <Card label="Account" value={`${ledger.account.code} · ${ledger.account.name}`} />
                <Card label="Opening Balance" value={ledger.openingBalance.toFixed(2)} />
                <Card label="Entries" value={ledger.total.toLocaleString()} />
              </div>
              {ledger.items.length === 0 ? <Empty>No ledger entries found.</Empty> : (
                <Table
                  data={ledger.items}
                  getRowKey={(item) => item.entryId}
                  emptyMessage="No ledger entries found."
                  columns={[
                    { key: "date", header: "Date", cell: (item) => new Date(item.entryDate).toLocaleDateString() },
                    { key: "journal", header: "Journal", cell: (item) => item.entryNumber },
                    { key: "description", header: "Description", cell: (item) => item.description },
                    { key: "debit", header: "Debit", cell: (item) => money(item.debit, item.currency) },
                    { key: "credit", header: "Credit", cell: (item) => money(item.credit, item.currency) },
                    { key: "movement", header: "Movement", cell: (item) => money(item.movement, item.currency) },
                    { key: "balance", header: "Running Balance", cell: (item) => <span className="font-semibold">{money(item.runningBalance, item.currency)}</span> },
                  ]}
                />
              )}
            </>
          )}
        </section>
      )}

      {section in recordConfig && (
        <section className="space-y-4">
          {showForm && (
            <form onSubmit={handleCreateRecord}
              className="grid gap-3 rounded-xl border bg-white p-4 dark:border-gray-800 dark:bg-gray-900 md:grid-cols-2">
              <h2 className="font-semibold md:col-span-2">Create {title} Record</h2>
              <label className="space-y-1 text-sm">Name
                <input required minLength={2} className={inputClass} value={recordForm.name}
                  onChange={(e) => setRecordForm({ ...recordForm, name: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm">Amount
                <input required type="number" min="0.01" step="0.01" className={inputClass} value={recordForm.amount}
                  onChange={(e) => setRecordForm({ ...recordForm, amount: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm">Currency
                <input required maxLength={3} className={inputClass} value={recordForm.currency}
                  onChange={(e) => setRecordForm({ ...recordForm, currency: e.target.value.toUpperCase() })} />
              </label>
              <label className="space-y-1 text-sm">Date
                <input required type="date" className={inputClass} value={recordForm.occurredAt}
                  onChange={(e) => setRecordForm({ ...recordForm, occurredAt: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm">Category
                <input className={inputClass} value={recordForm.category}
                  onChange={(e) => setRecordForm({ ...recordForm, category: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm">Reference
                <input className={inputClass} value={recordForm.reference}
                  onChange={(e) => setRecordForm({ ...recordForm, reference: e.target.value })} />
              </label>
              <label className="space-y-1 text-sm md:col-span-2">Related Chart Account
                <select className={inputClass} value={recordForm.accountId}
                  onChange={(e) => setRecordForm({ ...recordForm, accountId: e.target.value })}>
                  <option value="">No linked account</option>
                  {activeAccounts
                    .filter((a) => a.type === ({
                      INCOME: "REVENUE",
                      EXPENSE: "EXPENSE",
                      ASSET: "ASSET",
                      LIABILITY: "LIABILITY",
                    }[recordConfig[section as keyof typeof recordConfig].type]))
                    .map((a) => <option key={a._id} value={a._id}>{a.code} — {a.name}</option>)}
                </select>
              </label>
              <label className="space-y-1 text-sm md:col-span-2">Description
                <textarea className={inputClass} value={recordForm.description}
                  onChange={(e) => setRecordForm({ ...recordForm, description: e.target.value })} />
              </label>
              <div className="flex gap-2 md:col-span-2">
                <button disabled={saving} className={buttonClass}>{saving ? "Saving..." : "Save Draft"}</button>
                <button type="button" onClick={() => setShowForm(false)} className="rounded-lg border px-4 py-2 text-sm">Cancel</button>
              </div>
            </form>
          )}

          <div className="grid gap-3 rounded-xl border p-4 dark:border-gray-800 md:grid-cols-3">
            <label className="space-y-1 text-sm">Status
              <select className={inputClass} value={recordStatus}
                onChange={(e) => setRecordStatus(e.target.value as RecordStatus | "")}>
                <option value="">All statuses</option>
                <option value="DRAFT">Draft</option>
                <option value="APPROVED">Approved</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </label>
            <label className="space-y-1 text-sm">From
              <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="space-y-1 text-sm">To
              <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>

          {loading ? <Loading /> : records.length === 0 ? <Empty>{`No ${title.toLowerCase()} records found.`}</Empty> : (
            <Table
              data={records}
              getRowKey={(record) => record._id}
              emptyMessage={`No ${title.toLowerCase()} records found.`}
              columns={[
                { key: "name", header: "Name", cell: (record) => <span className="font-medium">{record.name}</span> },
                { key: "amount", header: "Amount", cell: (record) => money(record.amount, record.currency) },
                { key: "date", header: "Date", cell: (record) => new Date(record.occurredAt).toLocaleDateString() },
                { key: "category", header: "Category", cell: (record) => record.category || "—" },
                { key: "reference", header: "Reference", cell: (record) => record.reference || "—" },
                { key: "status", header: "Status", cell: (record) => record.status },
                {
                  key: "actions",
                  header: "Actions",
                  cell: (record) =>
                    record.status === "DRAFT" ? (
                      <div className="flex flex-wrap gap-2">
                        <button disabled={saving} onClick={() => void updateRecordStatus(record._id, "approve")}
                          className="rounded-lg bg-emerald-700 px-3 py-1 text-xs text-white">Approve</button>
                        <button disabled={saving} onClick={() => void updateRecordStatus(record._id, "reject")}
                          className="rounded-lg border px-3 py-1 text-xs">Reject</button>
                        <button disabled={saving} onClick={() => void updateRecordStatus(record._id, "delete")}
                          className="rounded-lg border border-red-300 px-3 py-1 text-xs text-red-700">Delete</button>
                      </div>
                    ) : null,
                },
              ]}
            />
          )}
        </section>
      )}

      {(section === "profit-loss" || section === "balance-sheet" || section === "cash-flow") && (
        <section className="space-y-4">
          <div className="grid gap-3 rounded-xl border p-4 dark:border-gray-800 md:grid-cols-4">
            {section !== "balance-sheet" && (
              <>
                <label className="space-y-1 text-sm">From
                  <input type="date" className={inputClass} value={from} onChange={(e) => setFrom(e.target.value)} />
                </label>
                <label className="space-y-1 text-sm">To
                  <input type="date" className={inputClass} value={to} onChange={(e) => setTo(e.target.value)} />
                </label>
              </>
            )}
            <label className="space-y-1 text-sm">Currency
              <input maxLength={3} className={inputClass} value={currency}
                onChange={(e) => setCurrency(e.target.value.toUpperCase())} />
            </label>
            <button type="button" className={buttonClass} onClick={() => void load()}>Generate Report</button>
          </div>

          {loading ? <Loading /> : !report || report.reports.length === 0 ? (
            <Empty>No posted journal data found for this report.</Empty>
          ) : report.reports.map((item) => (
            <div key={item.currency} className="space-y-4 rounded-xl border p-4 dark:border-gray-800">
              <h2 className="text-lg font-semibold">{title} · {item.currency}</h2>

              {section === "profit-loss" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Card label="Revenue" value={money(item.revenue || 0, item.currency)} />
                    <Card label="Expenses" value={money(item.expenses || 0, item.currency)} />
                    <Card label="Net Profit / Loss" value={money(item.netProfit || 0, item.currency)} />
                  </div>
                  <h3 className="font-semibold">Revenue Accounts</h3>
                  <Table
                    data={item.revenueAccounts || []}
                    getRowKey={(account) => account.code}
                    emptyMessage="No revenue accounts found."
                    columns={[
                      { key: "code", header: "Code", cell: (account) => account.code },
                      { key: "account", header: "Account", cell: (account) => account.name },
                      { key: "amount", header: "Amount", cell: (account) => money(account.amount, item.currency) },
                    ]}
                  />
                  <h3 className="font-semibold">Expense Accounts</h3>
                  <Table
                    data={item.expenseAccounts || []}
                    getRowKey={(account) => account.code}
                    emptyMessage="No expense accounts found."
                    columns={[
                      { key: "code", header: "Code", cell: (account) => account.code },
                      { key: "account", header: "Account", cell: (account) => account.name },
                      { key: "amount", header: "Amount", cell: (account) => money(account.amount, item.currency) },
                    ]}
                  />
                </>
              )}

              {section === "balance-sheet" && (
                <>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <Card label="Assets" value={money(item.assets || 0, item.currency)} />
                    <Card label="Liabilities" value={money(item.liabilities || 0, item.currency)} />
                    <Card label="Equity" value={money(item.equity || 0, item.currency)} />
                  </div>
                  <p className="text-sm text-gray-500">
                    Balance check: {money(item.balanceCheck || 0, item.currency)}
                  </p>
                  {(["assets", "liabilities", "equity"] as const).map((key) => (
                    <div key={key}>
                      <h3 className="mb-2 font-semibold capitalize">{key}</h3>
                      <Table
                        data={item.accounts?.[key] || []}
                        getRowKey={(account) => account.code}
                        emptyMessage={`No ${key} accounts found.`}
                        columns={[
                          { key: "code", header: "Code", cell: (account) => account.code },
                          { key: "account", header: "Account", cell: (account) => account.name },
                          { key: "balance", header: "Balance", cell: (account) => money(account.balance, item.currency) },
                        ]}
                      />
                    </div>
                  ))}
                </>
              )}

              {section === "cash-flow" && (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
                  <Card label="Operating" value={money(item.operating || 0, item.currency)} />
                  <Card label="Investing" value={money(item.investing || 0, item.currency)} />
                  <Card label="Financing" value={money(item.financing || 0, item.currency)} />
                  <Card label="Unclassified" value={money(item.unclassified || 0, item.currency)} />
                  <Card label="Net Cash Change" value={money(item.netCashChange || 0, item.currency)} />
                </div>
              )}
            </div>
          ))}
          {report?.note && <p className="text-xs text-gray-500">{report.note}</p>}
        </section>
      )}

      {section === "reports" && (
        <section className="grid gap-4 md:grid-cols-3">
          <a href="/admin/accounting/profit-loss" className="rounded-xl border p-5 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900">
            <ArrowUpCircle className="mb-3 text-emerald-600" />
            <h2 className="font-semibold">Profit & Loss</h2>
            <p className="mt-1 text-sm text-gray-500">Revenue, expenses and net profit.</p>
          </a>
          <a href="/admin/accounting/balance-sheet" className="rounded-xl border p-5 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900">
            <Wallet className="mb-3 text-blue-600" />
            <h2 className="font-semibold">Balance Sheet</h2>
            <p className="mt-1 text-sm text-gray-500">Assets, liabilities and equity.</p>
          </a>
          <a href="/admin/accounting/cash-flow" className="rounded-xl border p-5 hover:bg-gray-50 dark:border-gray-800 dark:hover:bg-gray-900">
            <Activity className="mb-3 text-violet-600" />
            <h2 className="font-semibold">Cash Flow</h2>
            <p className="mt-1 text-sm text-gray-500">Operating, investing and financing flows.</p>
          </a>
        </section>
      )}
    </main>
  );
}
