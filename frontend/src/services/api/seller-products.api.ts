import { sellerAuthClient } from "./seller-auth-client";

export type SellerProductStatus =
  | "DRAFT"
  | "ACTIVE"
  | "INACTIVE"
  | "ARCHIVED";

export type SellerSubmissionStatus =
  | "PENDING"
  | "APPROVED"
  | "REJECTED"
  | "SUSPENDED";

export interface SellerProduct {
  _id: string;
  name: string;
  slug?: string;
  sku?: string;
  price: number;
  currency?: string;
  stockQuantity?: number;
  trackInventory?: boolean;
  status: SellerProductStatus;
  categoryId?: string | { _id?: string; name?: string };
  type?: "SIMPLE" | "VARIABLE" | "DIGITAL" | "SERVICE";
  description?: string;
  shortDescription?: string;
  barcode?: string;
  compareAtPrice?: number;
  requiresShipping?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface SellerDeliveryMethodOption {
  _id: string;
  code: string;
  name: string;
  description?: string;
  estimatedMinMinutes: number;
  estimatedMaxMinutes: number;
  maximumDistanceKm?: number;
  requiresLiveRider: boolean;
  requiresAreaCoverage: boolean;
}

export interface SellerDeliveryMethodRequest {
  _id: string;
  methodId: string | { _id: string; code?: string; name?: string };
  status: "PENDING" | "APPROVED" | "REJECTED";
  requestedAt: string;
  reviewedAt?: string;
  rejectionReason?: string;
}

export interface SellerProductSubmission {
  _id: string;
  status: SellerSubmissionStatus;
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  deliveryMethodRequests?: SellerDeliveryMethodRequest[];
}

export interface SellerProductRow {
  product: SellerProduct;
  submission: SellerProductSubmission | null;
}

export interface SellerProductPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface SellerProductListResult {
  products: SellerProductRow[];
  pagination: SellerProductPagination;
}

export interface SellerProductCreateInput {
  name: string;
  categoryId: string;
  price: number;
  type?: "SIMPLE" | "VARIABLE" | "DIGITAL" | "SERVICE";
  description?: string;
  shortDescription?: string;
  sku?: string;
  barcode?: string;
  currency?: string;
  trackInventory?: boolean;
  stockQuantity?: number;
  lowStockThreshold?: number;
  inventoryPolicy?: "DENY" | "CONTINUE";
  requiresShipping?: boolean;
  requestedDeliveryMethodIds?: string[];
}

export type SellerProductUpdateInput = Partial<SellerProductCreateInput>;

export interface SellerProductDetailResult {
  product: SellerProduct;
  submission: SellerProductSubmission | null;
}

export interface SellerProductListParams {
  page: number;
  limit: number;
  search?: string;
  status?: SellerProductStatus;
  sortBy?: "createdAt" | "updatedAt" | "name" | "price";
  sortOrder?: "asc" | "desc";
}

interface ApiResponse<T> {
  success: boolean;
  message?: string;
  data: T;
  pagination?: SellerProductPagination;
}

export const sellerProductsApi = {
  async deliveryMethodOptions(): Promise<SellerDeliveryMethodOption[]> {
    const response = await sellerAuthClient.get<
      ApiResponse<SellerDeliveryMethodOption[]>
    >("/seller-products/delivery-method-options");
    return response.data.data ?? [];
  },

  async getById(id: string): Promise<SellerProductDetailResult> {
    const response = await sellerAuthClient.get<
      ApiResponse<SellerProductDetailResult>
    >(`/seller-products/${encodeURIComponent(id)}`);

    return response.data.data;
  },

  async update(
    id: string,
    input: SellerProductUpdateInput,
  ): Promise<SellerProductDetailResult> {
    const response = await sellerAuthClient.patch<
      ApiResponse<SellerProductDetailResult>
    >(`/seller-products/${encodeURIComponent(id)}`, input);

    return response.data.data;
  },

  async resubmit(id: string): Promise<SellerProductDetailResult> {
    const response = await sellerAuthClient.post<
      ApiResponse<SellerProductDetailResult>
    >(`/seller-products/${encodeURIComponent(id)}/resubmit`);

    return response.data.data;
  },

  async create(input: SellerProductCreateInput): Promise<{
    product: SellerProduct;
    submission: SellerProductSubmission;
  }> {
    const response = await sellerAuthClient.post<
      ApiResponse<{
        product: SellerProduct;
        submission: SellerProductSubmission;
      }>
    >("/seller-products", input);

    return response.data.data;
  },


  async list(
    params: SellerProductListParams,
  ): Promise<SellerProductListResult> {
    const response = await sellerAuthClient.get<
      ApiResponse<SellerProductRow[]>
    >("/seller-products", { params });

    return {
      products: response.data.data ?? [],
      pagination: response.data.pagination ?? {
        page: params.page,
        limit: params.limit,
        total: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
    };
  },
};
