import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export type TicketStatus =
  | "OPEN"
  | "IN_PROGRESS"
  | "WAITING_FOR_CUSTOMER"
  | "WAITING_FOR_USER"
  | "RESOLVED"
  | "CLOSED";

export interface CustomerTicket {
  _id: string;
  ticketNumber: string;
  subject: string;
  description: string;
  category: string;
  status: TicketStatus;
  priority: "LOW" | "MEDIUM" | "HIGH" | "URGENT";
  createdAt: string;
  updatedAt: string;
  lastMessageAt?: string;
}

export interface CustomerTicketMessage {
  _id: string;
  authorType: "CUSTOMER" | "SELLER" | "RIDER" | "ADMIN" | "OWNER";
  message: string;
  createdAt: string;
}

export interface TicketDetails {
  ticket: CustomerTicket;
  messages: CustomerTicketMessage[];
}

export interface SupportFaqCategory {
  _id: string;
  name: string;
  slug: string;
  description?: string;
}

export interface SupportFaq {
  _id: string;
  question: string;
  answer: string;
  categoryId: string | SupportFaqCategory;
  isPublished: boolean;
}

export const customerSupportApi = {
  async createTicket(input: {
    subject: string;
    description: string;
    category: string;
  }): Promise<CustomerTicket> {
    const response = await apiClient.post<ApiResponse<CustomerTicket>>(
      "/tickets",
      input,
    );
    return response.data.data;
  },

  async getMyTickets(): Promise<CustomerTicket[]> {
    const response = await apiClient.get<ApiResponse<CustomerTicket[]>>(
      "/tickets/my",
      { params: { page: 1, limit: 100 } },
    );
    return response.data.data ?? [];
  },

  async getTicket(ticketId: string): Promise<TicketDetails> {
    const response = await apiClient.get<ApiResponse<TicketDetails>>(
      `/tickets/${ticketId}`,
    );
    return response.data.data;
  },

  async replyToTicket(
    ticketId: string,
    message: string,
  ): Promise<CustomerTicket> {
    const response = await apiClient.post<ApiResponse<CustomerTicket>>(
      `/tickets/${ticketId}/replies`,
      { message },
    );
    return response.data.data;
  },

  async closeTicket(ticketId: string): Promise<CustomerTicket> {
    const response = await apiClient.post<ApiResponse<CustomerTicket>>(
      `/tickets/${ticketId}/close`,
    );
    return response.data.data;
  },

  async getFaqCategories(): Promise<SupportFaqCategory[]> {
    const response = await apiClient.get<ApiResponse<SupportFaqCategory[]>>(
      "/faq/categories",
    );
    return response.data.data ?? [];
  },

  async getFaqs(search?: string): Promise<SupportFaq[]> {
    const response = await apiClient.get<ApiResponse<SupportFaq[]>>(
      "/faq/faqs",
      {
        params: { page: 1, limit: 100, ...(search ? { search } : {}) },
      },
    );
    return response.data.data ?? [];
  },
};
