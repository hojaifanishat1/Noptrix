import { z } from "zod";
import { ORDER_STATUSES, ORDER_PAYMENT_STATUSES } from "../orders/order.types";

const objectId = z.string().trim().regex(/^[a-f\d]{24}$/i, "Invalid ID");

export const sellerOrdersAdminQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sellerId: objectId.optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  paymentStatus: z.enum(ORDER_PAYMENT_STATUSES).optional(),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
});

export const sellerReviewsAdminQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  sellerId: objectId.optional(),
  status: z.enum(["PENDING", "APPROVED", "REJECTED"]).optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
});

export const sellerPerformanceParamsSchema = z.object({
  sellerId: objectId,
});

export type SellerOrdersAdminQuery = z.infer<typeof sellerOrdersAdminQuerySchema>;
export type SellerReviewsAdminQuery = z.infer<typeof sellerReviewsAdminQuerySchema>;
