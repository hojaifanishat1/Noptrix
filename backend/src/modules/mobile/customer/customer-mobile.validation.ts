import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid ID.");

export const mobileCartItemSchema = z.object({
  productId: objectId,
  variantId: objectId.optional(),
  quantity: z.number().int().min(1).max(1000),
}).passthrough();

export const mobileCartItemParamsSchema = z.object({
  itemId: objectId,
});

export const mobileCartProductParamsSchema = z.object({
  productId: objectId,
  variantId: objectId.optional(),
});

export const mobileCartUpdateSchema = z.object({
  quantity: z.number().int().min(1).max(1000),
});

export const mobileOrderCreateSchema = z.object({
  checkoutId: objectId,
});

export const mobileOrderParamsSchema = z.object({
  orderId: objectId,
});

export const mobileOrderQuerySchema = z.object({
  status: z.string().optional(),
  paymentStatus: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  sort: z.enum(["newest", "oldest"]).default("newest"),
});
