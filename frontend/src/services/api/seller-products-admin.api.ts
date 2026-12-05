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

export interface PendingSellerDeliveryRequest {
  _id: string;
  sellerId?: { _id?: string; businessName?: string; sellerCode?: string } | string;
  productId?: { _id?: string; name?: string; sku?: string } | string;
  deliveryMethodRequests?: Array<{
    _id: string;
    methodId: { _id?: string; code?: string; name?: string } | string;
    status: "PENDING" | "APPROVED" | "REJECTED";
    requestedAt: string;
    rejectionReason?: string;
  }>;
}

export const sellerProductsAdminApi = {
  async pendingDeliveryRequests(): Promise<PendingSellerDeliveryRequest[]> {
    const response = await apiClient.get<ApiResponse<PendingSellerDeliveryRequest[]>>(
      "/seller-products/admin/delivery-method-requests",
    );
    return response.data.data ?? [];
  },

  async reviewDeliveryRequest(
    submissionId: string,
    requestId: string,
    decision: "APPROVED" | "REJECTED",
    rejectionReason?: string,
  ): Promise<unknown> {
    const response = await apiClient.patch<ApiResponse<unknown>>(
      `/seller-products/admin/${encodeURIComponent(submissionId)}/delivery-method-requests/${encodeURIComponent(requestId)}/review`,
      { decision, ...(rejectionReason ? { rejectionReason } : {}) },
    );
    return response.data.data;
  },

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
