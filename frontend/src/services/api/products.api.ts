import apiClient from "@/services/api/client";
import type { ApiResponse } from "@/types/api";

import type {
  ProductFilters,
  ProductListResponse,
} from "@/features/products/product.types";

export type StorefrontChannel = "NOPTRIX" | "MINUTES";

export interface PublicProductFilters extends ProductFilters {
  channel?: StorefrontChannel;
}

export const productsApi = {
  async listPublic(
    filters: PublicProductFilters = {},
  ): Promise<ProductListResponse> {
    const response = await apiClient.get<
      ApiResponse<ProductListResponse>
    >("/products/public", {
      params: filters,
    });

    return response.data.data;
  },
};
