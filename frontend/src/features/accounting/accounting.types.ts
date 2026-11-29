
export type AccountType =
  | "ASSET"
  | "LIABILITY"
  | "EQUITY"
  | "REVENUE"
  | "EXPENSE";

export type CashFlowCategory =
  | "OPERATING"
  | "INVESTING"
  | "FINANCING";

export type JournalStatus = "DRAFT" | "POSTED" | "REVERSED";
export type RecordStatus = "DRAFT" | "APPROVED" | "REJECTED";
export type RecordType = "INCOME" | "EXPENSE" | "ASSET" | "LIABILITY";

export interface ChartAccount {
  _id: string;
  code: string;
  name: string;
  type: AccountType;
  parentId?: string;
  description?: string;
  isCashAccount: boolean;
  cashFlowCategory?: CashFlowCategory;
  isSystem: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface JournalLine {
  accountId: string;
  description?: string;
  debit: number;
  credit: number;
}

export interface JournalEntry {
  _id: string;
  entryNumber: string;
  entryDate: string;
  description: string;
  referenceType?: string;
  referenceId?: string;
  currency: string;
  lines: JournalLine[];
  totalDebit: number;
  totalCredit: number;
  status: JournalStatus;
  createdBy?: string;
  postedBy?: string;
  postedAt?: string;
  createdAt: string;
}

export interface AccountingRecord {
  _id: string;
  type: RecordType;
  name: string;
  description?: string;
  amount: number;
  currency: string;
  occurredAt: string;
  category?: string;
  accountId?: string;
  reference?: string;
  status: RecordStatus;
  createdAt: string;
  approvedAt?: string;
}

export interface PageResult<T> {
  items: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface JournalListResult {
  items: JournalEntry[];
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface FinancialReport {
  report: "PROFIT_LOSS" | "BALANCE_SHEET" | "CASH_FLOW";
  period?: {
    from?: string;
    to?: string;
    asOf?: string;
  };
  reports: Array<{
    currency: string;
    revenue?: number;
    expenses?: number;
    netProfit?: number;
    assets?: number;
    liabilities?: number;
    equity?: number;
    balanceCheck?: number;
    operating?: number;
    investing?: number;
    financing?: number;
    unclassified?: number;
    netCashChange?: number;
    revenueAccounts?: Array<{
      code: string;
      name: string;
      amount: number;
    }>;
    expenseAccounts?: Array<{
      code: string;
      name: string;
      amount: number;
    }>;
    accounts?: {
      assets: Array<{ code: string; name: string; balance: number }>;
      liabilities: Array<{ code: string; name: string; balance: number }>;
      equity: Array<{ code: string; name: string; balance: number }>;
    };
  }>;
  note?: string;
}
