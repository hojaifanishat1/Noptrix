import apiClient from "@/services/api/client";
import type { ApiResponse } from "@/types/api";
import type {
  ProductFamily,
  CreateProductFamilyInput,
} from "@/features/product-families/product-family.types";

export const productFamiliesAdminApi = {
  async list(): Promise<ProductFamily[]> {
    const response = await apiClient.get<ApiResponse<ProductFamily[]>>(
      "/product-families",
    );
    return response.data.data ?? [];
  },

  async create(input: CreateProductFamilyInput): Promise<ProductFamily> {
    const response = await apiClient.post<ApiResponse<ProductFamily>>(
      "/product-families",
      input,
    );
    return response.data.data;
  },

  async rename(id: string, name: string): Promise<ProductFamily> {
    const response = await apiClient.patch<ApiResponse<ProductFamily>>(
      `/product-families/${id}`,
      { name },
    );
    return response.data.data;
  },

  async addProducts(
    id: string,
    productIds: string[],
  ): Promise<ProductFamily> {
    const response = await apiClient.post<ApiResponse<ProductFamily>>(
      `/product-families/${id}/products`,
      { productIds },
    );
    return response.data.data;
  },

  async removeProduct(
    id: string,
    productId: string,
  ): Promise<ProductFamily> {
    const response = await apiClient.delete<ApiResponse<ProductFamily>>(
      `/product-families/${id}/products/${productId}`,
    );
    return response.data.data;
  },

  async delete(id: string): Promise<void> {
    await apiClient.delete(`/product-families/${id}`);
  },
};
