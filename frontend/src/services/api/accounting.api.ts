
import apiClient from "@/services/api/client";
import type { ApiResponse } from "@/types/api";

import type {
  AccountingRecord,
  AccountType,
  CashFlowCategory,
  ChartAccount,
  FinancialReport,
  JournalEntry,
  JournalListResult,
  PageResult,
  RecordType,
} from "@/features/accounting/accounting.types";

type Query = {
  from?: string;
  to?: string;
  page?: number;
  limit?: number;
  status?: string;
  currency?: string;
  search?: string;
  type?: AccountType;
  isActive?: boolean;
};

const recordPath: Record<RecordType, string> = {
  INCOME: "income",
  EXPENSE: "expenses",
  ASSET: "assets",
  LIABILITY: "liabilities",
};

export const accountingApi = {
  async listAccounts(query: {
    type?: AccountType;
    isActive?: boolean;
    search?: string;
  } = {}): Promise<ChartAccount[]> {
    const response = await apiClient.get<ApiResponse<ChartAccount[]>>(
      "/accounting/chart-of-accounts",
      { params: query },
    );
    return response.data.data ?? [];
  },

  async createAccount(input: {
    code: string;
    name: string;
    type: AccountType;
    parentId?: string;
    description?: string;
    isCashAccount: boolean;
    cashFlowCategory?: CashFlowCategory;
  }): Promise<ChartAccount> {
    const response = await apiClient.post<ApiResponse<ChartAccount>>(
      "/accounting/chart-of-accounts",
      input,
    );
    return response.data.data;
  },

  async updateAccount(
    id: string,
    input: Partial<{
      name: string;
      description: string;
      isActive: boolean;
      isCashAccount: boolean;
      cashFlowCategory: CashFlowCategory | null;
    }>,
  ): Promise<ChartAccount> {
    const response = await apiClient.patch<ApiResponse<ChartAccount>>(
      `/accounting/chart-of-accounts/${encodeURIComponent(id)}`,
      input,
    );
    return response.data.data;
  },

  async listJournals(query: Query = {}): Promise<JournalListResult> {
    const response = await apiClient.get<ApiResponse<JournalListResult>>(
      "/accounting/journal",
      { params: query },
    );
    return response.data.data;
  },

  async createJournal(input: {
    entryDate: string;
    description: string;
    currency: string;
    referenceType?: string;
    referenceId?: string;
    lines: Array<{
      accountId: string;
      description?: string;
      debit: number;
      credit: number;
    }>;
  }): Promise<JournalEntry> {
    const response = await apiClient.post<ApiResponse<JournalEntry>>(
      "/accounting/journal",
      input,
    );
    return response.data.data;
  },

  async postJournal(id: string): Promise<JournalEntry> {
    const response = await apiClient.post<ApiResponse<JournalEntry>>(
      `/accounting/journal/${encodeURIComponent(id)}/post`,
    );
    return response.data.data;
  },

  async reverseJournal(
    id: string,
    input: { entryDate?: string; description?: string } = {},
  ): Promise<JournalEntry> {
    const response = await apiClient.post<ApiResponse<JournalEntry>>(
      `/accounting/journal/${encodeURIComponent(id)}/reverse`,
      input,
    );
    return response.data.data;
  },

  async getLedger(query: {
    accountId: string;
    from?: string;
    to?: string;
    page?: number;
    limit?: number;
  }) {
    const response = await apiClient.get<
      ApiResponse<{
        account: {
          id: string;
          code: string;
          name: string;
          type: AccountType;
        };
        items: Array<{
          entryId: string;
          entryNumber: string;
          entryDate: string;
          description: string;
          currency: string;
          debit: number;
          credit: number;
          movement: number;
          runningBalance: number;
        }>;
        page: number;
        limit: number;
        total: number;
        pages: number;
        openingBalance: number;
      }>
    >("/accounting/ledger", { params: query });
    return response.data.data;
  },

  async listRecords(
    type: RecordType,
    query: Query = {},
  ): Promise<PageResult<AccountingRecord>> {
    const response = await apiClient.get<
      ApiResponse<PageResult<AccountingRecord>>
    >(`/accounting/${recordPath[type]}`, { params: query });
    return response.data.data;
  },

  async createRecord(
    type: RecordType,
    input: {
      name: string;
      description?: string;
      amount: number;
      currency: string;
      occurredAt: string;
      category?: string;
      accountId?: string;
      reference?: string;
    },
  ): Promise<AccountingRecord> {
    const response = await apiClient.post<ApiResponse<AccountingRecord>>(
      `/accounting/${recordPath[type]}`,
      input,
    );
    return response.data.data;
  },

  async approveRecord(id: string): Promise<AccountingRecord> {
    const response = await apiClient.post<ApiResponse<AccountingRecord>>(
      `/accounting/records/${encodeURIComponent(id)}/approve`,
    );
    return response.data.data;
  },

  async rejectRecord(id: string): Promise<AccountingRecord> {
    const response = await apiClient.post<ApiResponse<AccountingRecord>>(
      `/accounting/records/${encodeURIComponent(id)}/reject`,
    );
    return response.data.data;
  },

  async deleteRecord(id: string): Promise<void> {
    await apiClient.delete(
      `/accounting/records/${encodeURIComponent(id)}`,
    );
  },

  async getReport(
    report: "profit-loss" | "balance-sheet" | "cash-flow",
    query: { from?: string; to?: string; currency?: string } = {},
  ): Promise<FinancialReport> {
    const response = await apiClient.get<ApiResponse<FinancialReport>>(
      `/accounting/reports/${report}`,
      { params: query },
    );
    return response.data.data;
  },
};
