import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export type TicketSourceType = "CUSTOMER" | "SELLER" | "RIDER";

export type TicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_CUSTOMER"
  | "WAITING_FOR_USER"
  | "RESOLVED"
  | "CLOSED";

export type TicketPriority =
  | "LOW"
  | "MEDIUM"
  | "HIGH"
  | "URGENT";

export interface SupportTicket {
  _id: string;
  ticketNumber: string;
  sourceType?: TicketSourceType;
  sourceId?: string;
  customerId?: {
    _id: string;
    name?: string;
    email?: string;
  } | string;
  subject: string;
  description: string;
  category: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedAdminId?: unknown;
  assignedOwnerUserId?: unknown;
  lastMessageAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TicketMessage {
  _id: string;
  ticketId: string;
  authorId: string;
  authorType: "CUSTOMER" | "SELLER" | "RIDER" | "ADMIN" | "OWNER";
  message: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface TicketPagination {
  page: number;
  limit: number;
  total: number;
  pages: number;
}

export interface TicketListResult {
  items: SupportTicket[];
  pagination?: TicketPagination;
}

export interface TicketFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: TicketStatus;
  priority?: TicketPriority;
  sourceType?: TicketSourceType;
}

const BASE = "/tickets";

function normalizeList(
  data: unknown,
  meta?: TicketPagination,
): TicketListResult {
  if (Array.isArray(data)) {
    return { items: data as SupportTicket[], pagination: meta };
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;

    return {
      items: Array.isArray(record.items)
        ? record.items as SupportTicket[]
        : [],
      pagination:
        (record.pagination as TicketPagination | undefined) ?? meta,
    };
  }

  return { items: [], pagination: meta };
}

export const ticketsApi = {
  async getAdminInbox(
    filters: TicketFilters = {},
  ): Promise<TicketListResult> {
    const response = await apiClient.get<
      ApiResponse<SupportTicket[]> & { meta?: TicketPagination }
    >(`${BASE}/admin/inbox`, { params: filters });

    return normalizeList(response.data.data, response.data.meta);
  },

  async getAdminTicket(
    ticketId: string,
  ): Promise<{
    ticket: SupportTicket;
    messages: TicketMessage[];
  }> {
    const response = await apiClient.get<
      ApiResponse<{
        ticket: SupportTicket;
        messages: TicketMessage[];
      }>
    >(`${BASE}/admin/${ticketId}`);

    return response.data.data;
  },

  async reply(
    ticketId: string,
    message: string,
  ): Promise<SupportTicket> {
    const response = await apiClient.post<ApiResponse<SupportTicket>>(
      `${BASE}/admin/${ticketId}/replies`,
      { message },
    );

    return response.data.data;
  },

  async addInternalNote(
    ticketId: string,
    message: string,
  ): Promise<SupportTicket> {
    const response = await apiClient.post<ApiResponse<SupportTicket>>(
      `${BASE}/admin/${ticketId}/internal-notes`,
      { message },
    );

    return response.data.data;
  },

  async update(
    ticketId: string,
    input: {
      status?: TicketStatus;
      priority?: TicketPriority;
    },
  ): Promise<SupportTicket> {
    const response = await apiClient.patch<ApiResponse<SupportTicket>>(
      `${BASE}/admin/${ticketId}`,
      input,
    );

    return response.data.data;
  },

  async assign(
    ticketId: string,
    input: { adminId: string } | { assigneeType: "OWNER" },
  ): Promise<SupportTicket> {
    const response = await apiClient.patch<ApiResponse<SupportTicket>>(
      `${BASE}/admin/${ticketId}/assignment`,
      input,
    );

    return response.data.data;
  },
};
