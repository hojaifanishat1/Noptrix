import apiClient from "./client";
import type { ApiResponse, PaginationMeta } from "@/types/api";

export type CustomerOrderStatus =
    | "PENDING"
    | "CONFIRMED"
    | "PROCESSING"
    | "READY_TO_SHIP"
    | "SHIPPED"
    | "DELIVERED"
    | "CANCELLED"
    | "RETURN_REQUESTED"
    | "RETURNED";

export type CustomerPaymentStatus =
    | "PENDING"
    | "AUTHORIZED"
    | "PAID"
    | "PARTIALLY_REFUNDED"
    | "REFUNDED"
    | "FAILED";

export interface CustomerOrderItem {
    _id?: string;
    productId: string;
    variantId?: string;
    sku?: string;
    productName: string;
    variantName?: string;
    imageUrl?: string;
    quantity: number;
    unitPrice: number;
    discountAmount: number;
    taxAmount: number;
    lineTotal: number;
    currency: string;
}

export interface CustomerOrder {
    _id: string;
    orderNumber: string;
    items: CustomerOrderItem[];
    status: CustomerOrderStatus;
    paymentStatus: CustomerPaymentStatus;
    paymentMethod: string;
    shippingMethod?: string;
    shippingAddress: {
        fullName: string;
        phone: string;
        addressLine1: string;
        addressLine2?: string;
        city: string;
        state?: string;
        postalCode?: string;
        country: string;
    };
    totals: {
        currency: string;
        itemCount: number;
        subtotal: number;
        discountAmount: number;
        shippingAmount: number;
        taxAmount: number;
        totalAmount: number;
        refundedAmount: number;
    };
    createdAt: string;
    updatedAt: string;
    deliveredAt?: string;
    cancelledAt?: string;
}

export interface CustomerOrderFilters {
    status?: CustomerOrderStatus;
    paymentStatus?: CustomerPaymentStatus;
    page?: number;
    limit?: number;
    search?: string;
    sort?: "newest" | "oldest";
}

interface CustomerOrderListApiResponse extends ApiResponse<CustomerOrder[]> {
    pagination: PaginationMeta;
}

export const customerOrdersApi = {
    async getAll(
        filters: CustomerOrderFilters = {},
    ): Promise<{
        items: CustomerOrder[];
        pagination: PaginationMeta;
    }> {
        const response =
            await apiClient.get<CustomerOrderListApiResponse>(
                "/orders",
                { params: filters },
            );

        return {
            items: response.data.data,
            pagination: response.data.pagination,
        };
    },

    async getById(orderId: string): Promise<CustomerOrder> {
        const response =
            await apiClient.get<ApiResponse<CustomerOrder>>(
                `/orders/${encodeURIComponent(orderId)}`,
            );

        return response.data.data;
    },
};
