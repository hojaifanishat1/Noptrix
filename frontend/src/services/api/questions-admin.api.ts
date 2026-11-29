import apiClient from "@/services/api/client";
import type { PaginationMeta } from "@/types/api";

export type QuestionStatus =
  | "PENDING"
  | "APPROVED"
  | "ANSWERED"
  | "REJECTED";

export interface AdminQuestion {
  _id: string;
  customerId: string;
  productId: string;
  question: string;
  status: QuestionStatus;
  answer?: {
    answer: string;
    answeredBy: string;
    answeredByRole: "ADMIN" | "SELLER";
    answeredAt: string;
  };
  moderationReason?: string;
  moderatedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AdminQuestionListResult {
  items: AdminQuestion[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

interface QuestionListResponse {
  success: boolean;
  data: AdminQuestionListResult;
}

interface QuestionActionResponse {
  success: boolean;
  data: AdminQuestion;
}

export const questionsAdminApi = {
  async list(filters: {
    page?: number;
    limit?: number;
    status?: QuestionStatus;
  } = {}): Promise<AdminQuestionListResult> {
    const response = await apiClient.get<QuestionListResponse>(
      "/questions/admin",
      {
        params: {
          page: filters.page ?? 1,
          limit: filters.limit ?? 20,
          ...(filters.status ? { status: filters.status } : {}),
        },
      },
    );

    return response.data.data;
  },

  async answer(questionId: string, answer: string): Promise<AdminQuestion> {
    const response = await apiClient.post<QuestionActionResponse>(
      `/questions/admin/${questionId}/answer`,
      { answer },
    );

    return response.data.data;
  },

  async moderate(
    questionId: string,
    status: "APPROVED" | "REJECTED",
    reason?: string,
  ): Promise<AdminQuestion> {
    const response = await apiClient.patch<QuestionActionResponse>(
      `/questions/admin/${questionId}/moderate`,
      {
        status,
        ...(reason ? { reason } : {}),
      },
    );

    return response.data.data;
  },
};
