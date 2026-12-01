import { z } from "zod";
import { SHIPPING_PROVIDER_STATUSES } from "./shipping-provider.types";

const providerBody = z.object({
  code: z.string().trim().min(2).max(50)
    .regex(/^[a-zA-Z0-9_-]+$/, "Code may contain letters, numbers, _ and -"),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  website: z.string().trim().max(500).optional().or(z.literal("")),
  trackingUrlTemplate: z.string().trim().max(1000).optional().or(z.literal("")),
  supportsTracking: z.boolean().default(false),
  status: z.enum(SHIPPING_PROVIDER_STATUSES).default("active"),
  notes: z.string().trim().max(1000).optional(),
});

export const createShippingProviderSchema = z.object({
  body: providerBody,
});

export const updateShippingProviderSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
  }),
  body: providerBody.partial(),
});

export const shippingProviderIdSchema = z.object({
  params: z.object({
    id: z.string().regex(/^[a-f\d]{24}$/i),
  }),
});

export const listShippingProvidersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(120).optional(),
    status: z.enum(SHIPPING_PROVIDER_STATUSES).optional(),
    sort: z.enum(["newest", "oldest", "name"]).default("name"),
  }),
});
