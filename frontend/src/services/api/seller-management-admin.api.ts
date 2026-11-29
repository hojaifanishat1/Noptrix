import apiClient from "@/services/api/client";
import type { PaginationMeta } from "@/types/api";

export type SellerOrderStatus =
  | "PENDING" | "CONFIRMED" | "PROCESSING" | "READY_TO_SHIP"
  | "SHIPPED" | "DELIVERED" | "CANCELLED"
  | "RETURN_REQUESTED" | "RETURNED";

export type SellerPaymentStatus =
  | "PENDING" | "AUTHORIZED" | "PAID"
  | "PARTIALLY_REFUNDED" | "REFUNDED" | "FAILED";

export type SellerReviewStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface SellerOrderItemAdmin {
  _id?: string;
  sellerId?: {
    _id?: string;
    sellerCode?: string;
    businessName?: string;
    email?: string;
  } | string;
  productName: string;
  quantity: number;
  fulfilledQuantity?: number;
  returnedQuantity?: number;
  unitPrice: number;
  lineTotal: number;
  currency: string;
}

export interface SellerOrderAdmin {
  _id: string;
  orderNumber: string;
  items: SellerOrderItemAdmin[];
  status: SellerOrderStatus;
  paymentStatus: SellerPaymentStatus;
  paymentMethod?: string;
  fulfillmentStatus?: string;
  shippingAddress?: {
    fullName?: string;
    phone?: string;
    city?: string;
    country?: string;
  };
  totals?: {
    totalAmount?: number;
    currency?: string;
  };
  createdAt: string;
}

export interface SellerReviewAdmin {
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
  orderId: string;
  rating: number;
  title?: string;
  comment: string;
  status: SellerReviewStatus;
  verifiedPurchase: boolean;
  helpfulCount: number;
  createdAt: string;
}

export interface SellerManagementList<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface SellerPerformance {
  seller: {
    _id: string;
    sellerCode: string;
    businessName: string;
    email: string;
    status: string;
    onboardingStatus: string;
    commissionRate?: number;
  };
  summary: {
    totalOrders: number;
    totalUnits: number;
    paidGrossAmount: number;
    reviewCount: number;
    approvedReviewCount: number;
    averageApprovedRating: number;
  };
  productStats: Array<{ _id: string; count: number }>;
  orderStats: Array<{
    _id: { status: string; paymentStatus: string; currency: string };
    orderIds: string[];
    units: number;
    grossAmount: number;
  }>;
  reviewStats: Array<{ _id: string; count: number; averageRating: number }>;
  payoutStats: Array<{
    _id: string;
    count: number;
    grossAmount: number;
    commissionAmount: number;
    netAmount: number;
  }>;
}

interface ListResponse<T> {
  success: boolean;
  message: string;
  data: T[];
  pagination: PaginationMeta;
}

interface OneResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export const sellerManagementAdminApi = {
  async orders(params: {
    page: number;
    limit: number;
    sellerId?: string;
    status?: string;
    paymentStatus?: string;
    search?: string;
  }): Promise<SellerManagementList<SellerOrderAdmin>> {
    const response = await apiClient.get<ListResponse<SellerOrderAdmin>>(
      "/seller-management/admin/orders",
      { params },
    );
    return {
      items: response.data.data ?? [],
      pagination: response.data.pagination,
    };
  },

  async reviews(params: {
    page: number;
    limit: number;
    sellerId?: string;
    status?: string;
    rating?: number;
  }): Promise<SellerManagementList<SellerReviewAdmin>> {
    const response = await apiClient.get<ListResponse<SellerReviewAdmin>>(
      "/seller-management/admin/reviews",
      { params },
    );
    return {
      items: response.data.data ?? [],
      pagination: response.data.pagination,
    };
  },

  async performance(sellerId: string): Promise<SellerPerformance> {
    const response = await apiClient.get<OneResponse<SellerPerformance>>(
      `/seller-management/admin/performance/${encodeURIComponent(sellerId)}`,
    );
    return response.data.data;
  },
};
