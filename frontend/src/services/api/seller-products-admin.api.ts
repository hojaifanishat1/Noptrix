import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export interface SellerProductSubmission {
  _id: string;
  status?: string;
  sellerId?: {
    _id?: string;
    businessName?: string;
    sellerCode?: string;
    email?: string;
  } | string;
  productId?: {
    _id?: string;
    name?: string;
    sku?: string;
    price?: number;
    status?: string;
  } | string;
  createdAt?: string;
}

export const sellerProductsAdminApi = {
  async pending(): Promise<SellerProductSubmission[]> {
    const response = await apiClient.get<
      ApiResponse<SellerProductSubmission[]>
    >("/seller-products/admin/pending");

    return response.data.data ?? [];
  },

  async review(
    id: string,
    decision: "APPROVED" | "REJECTED",
    rejectionReason?: string,
  ): Promise<unknown> {
    const response = await apiClient.patch<ApiResponse<unknown>>(
      `/seller-products/admin/${encodeURIComponent(id)}/review`,
      {
        decision,
        ...(rejectionReason ? { rejectionReason } : {}),
      },
    );

    return response.data.data;
  },
};
