import apiClient from "./client";
import type { ApiResponse, PaginationMeta } from "@/types/api";

export interface CustomerAddress {
    _id: string;
    userId: string | {
        _id: string;
        name: string;
        email?: string;
        phone?: string;
    };
    type: "HOME" | "WORK" | "OTHER";
    label?: string;
    fullName: string;
    phone: string;
    alternatePhone?: string;
    country: string;
    countryCode?: string;
    state: string;
    city: string;
    area?: string;
    postalCode?: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    location?: {
        latitude: number;
        longitude: number;
    };
    isDefault: boolean;
    createdAt: string;
    updatedAt: string;
}

export interface CustomerAddressInput {
    type?: CustomerAddress["type"];
    label?: string;
    fullName: string;
    phone: string;
    alternatePhone?: string;
    country: string;
    countryCode?: string;
    state: string;
    city: string;
    area?: string;
    postalCode?: string;
    addressLine1: string;
    addressLine2?: string;
    landmark?: string;
    location?: {
        latitude: number;
        longitude: number;
    };
    isDefault?: boolean;
}

export interface CustomerAddressFilters {
    page?: number;
    limit?: number;
    search?: string;
    type?: CustomerAddress["type"];
    isDefault?: boolean;
}

interface CustomerAddressListApiResponse
    extends ApiResponse<CustomerAddress[]> {
    pagination: PaginationMeta;
}

export const customerAddressesApi = {
    async getAll(
        filters: CustomerAddressFilters = {},
    ): Promise<{
        items: CustomerAddress[];
        pagination: PaginationMeta;
    }> {
        const response =
            await apiClient.get<CustomerAddressListApiResponse>(
                "/addresses/",
                { params: filters },
            );

        return {
            items: response.data.data,
            pagination: response.data.pagination,
        };
    },

    async getDefault(): Promise<CustomerAddress | null> {
        const response =
            await apiClient.get<ApiResponse<CustomerAddress | null>>(
                "/addresses/default",
            );

        return response.data.data;
    },

    async create(input: CustomerAddressInput): Promise<CustomerAddress> {
        const response =
            await apiClient.post<ApiResponse<CustomerAddress>>(
                "/addresses/",
                input,
            );

        return response.data.data;
    },

    async update(
        addressId: string,
        input: Partial<CustomerAddressInput>,
    ): Promise<CustomerAddress> {
        const response =
            await apiClient.patch<ApiResponse<CustomerAddress>>(
                `/addresses/${encodeURIComponent(addressId)}`,
                input,
            );

        return response.data.data;
    },

    async setDefault(addressId: string): Promise<CustomerAddress> {
        const response =
            await apiClient.patch<ApiResponse<CustomerAddress>>(
                `/addresses/${encodeURIComponent(addressId)}/default`,
            );

        return response.data.data;
    },

    async delete(addressId: string): Promise<void> {
        await apiClient.delete(
            `/addresses/${encodeURIComponent(addressId)}`,
        );
    },
};
