import apiClient from "@/services/api/client";
import type { PaginationMeta } from "@/types/api";

export type ReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface AdminReview {
  _id: string;
  productId: {
    _id?: string;
    name?: string;
    slug?: string;
  } | string;
  userId: {
    _id?: string;
    name?: string;
    email?: string;
  } | string;
  orderId: string | { _id?: string };
  rating: number;
  title?: string;
  comment: string;
  status: ReviewStatus;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminReviewFilters {
  page?: number;
  limit?: number;
  status?: ReviewStatus;
  rating?: number;
}

export interface AdminReviewListResult {
  items: AdminReview[];
  pagination: PaginationMeta;
}

interface ReviewListResponse {
  success: boolean;
  message: string;
  data: AdminReview[];
  pagination: PaginationMeta;
}

interface ReviewModerationResponse {
  success: boolean;
  message: string;
  data: AdminReview;
}

export const reviewsAdminApi = {
  async list(filters: AdminReviewFilters = {}): Promise<AdminReviewListResult> {
    const response = await apiClient.get<ReviewListResponse>("/reviews/admin", {
      params: {
        page: filters.page ?? 1,
        limit: filters.limit ?? 20,
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.rating ? { rating: filters.rating } : {}),
      },
    });

    return {
      items: response.data.data,
      pagination: response.data.pagination,
    };
  },

  async moderate(
    reviewId: string,
    status: "APPROVED" | "REJECTED",
  ): Promise<AdminReview> {
    const response = await apiClient.patch<ReviewModerationResponse>(
      `/reviews/${reviewId}/moderation`,
      { status },
    );

    return response.data.data;
  },
};
