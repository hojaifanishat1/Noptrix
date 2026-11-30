import { z } from "zod";

import { REFUND_REASONS, REFUND_STATUSES } from "./refund.types";

const objectIdSchema = z
  .string()
  .regex(/^[a-f\d]{24}$/i, "Invalid MongoDB ObjectId.");

const noteSchema = z.string().trim().max(1000).optional();

export const refundIdParamsSchema = z.object({
  refundId: objectIdSchema,
});

export const createRefundSchema = z
  .object({
    orderId: objectIdSchema,
    paymentId: objectIdSchema.optional(),
    cancellationId: objectIdSchema.optional(),
    returnId: objectIdSchema.optional(),
    amount: z.number().finite().positive().max(1_000_000_000),
    reason: z.enum(REFUND_REASONS),
    customerNote: noteSchema,
    idempotencyKey: z
      .string()
      .trim()
      .min(8)
      .max(200)
      .regex(/^[a-zA-Z0-9._:-]+$/),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.cancellationId && data.returnId) {
      ctx.addIssue({
        code: "custom",
        path: ["returnId"],
        message: "A refund cannot reference both a cancellation and a return.",
      });
    }

    if (!data.cancellationId && !data.returnId) {
      ctx.addIssue({
        code: "custom",
        path: ["cancellationId"],
        message: "A refund must reference an approved cancellation or return.",
      });
    }
  });

export const processRefundSchema = z
  .object({
    internalNote: z.string().trim().max(2000).optional(),
  })
  .strict();

export const manualRefundSchema = z
  .object({
    internalNote: z.string().trim().max(2000).optional(),
    refundDestination: z.enum(["MANUAL", "GIFT_CARD"]).default("MANUAL"),
    manualReference: z.string().trim().min(3).max(200).optional(),
    giftCardCode: z.string().trim().min(3).max(100).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (data.refundDestination === "MANUAL" && !data.manualReference) {
      ctx.addIssue({
        code: "custom",
        path: ["manualReference"],
        message: "Manual reference is required for manual refunds.",
      });
    }

    if (data.refundDestination === "GIFT_CARD" && !data.giftCardCode) {
      ctx.addIssue({
        code: "custom",
        path: ["giftCardCode"],
        message: "Gift Card code is required for Gift Card refunds.",
      });
    }

    if (data.refundDestination === "GIFT_CARD" && data.manualReference) {
      ctx.addIssue({
        code: "custom",
        path: ["manualReference"],
        message: "Manual reference is not used for Gift Card refunds.",
      });
    }
  });

export const refundQuerySchema = z
  .object({
    status: z.enum(REFUND_STATUSES).optional(),
    orderId: objectIdSchema.optional(),
    userId: objectIdSchema.optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    sort: z.enum(["newest", "oldest"]).default("newest"),
  })
  .strict();

export type CreateRefundBody = z.infer<typeof createRefundSchema>;
export type ProcessRefundBody = z.infer<typeof processRefundSchema>;
export type ManualRefundBody = z.infer<typeof manualRefundSchema>;
export type RefundQuery = z.infer<typeof refundQuerySchema>;
