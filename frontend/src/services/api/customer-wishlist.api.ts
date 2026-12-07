import apiClient from "./client";
import type { ApiResponse } from "@/types/api";

export type CustomerWishlistStatus = "ACTIVE" | "ARCHIVED";

export interface CustomerWishlistItem {
    _id?: string;
    productId: string;
    variantId?: string;
    addedAt: string;
}

export interface CustomerWishlist {
    _id: string;
    userId: string;
    name: string;
    description?: string;
    items: CustomerWishlistItem[];
    status: CustomerWishlistStatus;
    isDefault: boolean;
    createdAt?: string;
    updatedAt?: string;
}

export interface CustomerWishlistList {
    items: CustomerWishlist[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
}

export interface CustomerWishlistFilters {
    status?: CustomerWishlistStatus;
    search?: string;
    page?: number;
    limit?: number;
}

export const customerWishlistApi = {
    async getDefault(): Promise<CustomerWishlist> {
        const response =
            await apiClient.get<ApiResponse<CustomerWishlist>>(
                "/wishlists/default",
            );

        return response.data.data;
    },

    async getAll(
        filters: CustomerWishlistFilters = {},
    ): Promise<CustomerWishlistList> {
        const response =
            await apiClient.get<ApiResponse<CustomerWishlistList>>(
                "/wishlists",
                { params: filters },
            );

        return response.data.data;
    },

    async getById(wishlistId: string): Promise<CustomerWishlist> {
        const response =
            await apiClient.get<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}`,
            );

        return response.data.data;
    },

    async create(input: {
        name?: string;
        description?: string;
    } = {}): Promise<CustomerWishlist> {
        const response =
            await apiClient.post<ApiResponse<CustomerWishlist>>(
                "/wishlists",
                input,
            );

        return response.data.data;
    },

    async addItem(
        wishlistId: string,
        input: { productId: string; variantId?: string },
    ): Promise<CustomerWishlist> {
        const response =
            await apiClient.post<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}/items`,
                input,
            );

        return response.data.data;
    },

    async removeItem(
        wishlistId: string,
        itemId: string,
    ): Promise<CustomerWishlist> {
        const response =
            await apiClient.delete<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}/items/${encodeURIComponent(itemId)}`,
            );

        return response.data.data;
    },

    async clear(wishlistId: string): Promise<CustomerWishlist> {
        const response =
            await apiClient.delete<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}/items`,
            );

        return response.data.data;
    },

    async setDefault(wishlistId: string): Promise<CustomerWishlist> {
        const response =
            await apiClient.patch<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}/default`,
            );

        return response.data.data;
    },

    async archive(wishlistId: string): Promise<CustomerWishlist> {
        const response =
            await apiClient.patch<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}/archive`,
            );

        return response.data.data;
    },

    async update(
        wishlistId: string,
        input: { name?: string; description?: string },
    ): Promise<CustomerWishlist> {
        const response =
            await apiClient.patch<ApiResponse<CustomerWishlist>>(
                `/wishlists/${encodeURIComponent(wishlistId)}`,
                input,
            );

        return response.data.data;
    },

    async delete(wishlistId: string): Promise<void> {
        await apiClient.delete(
            `/wishlists/${encodeURIComponent(wishlistId)}`,
        );
    },
};
