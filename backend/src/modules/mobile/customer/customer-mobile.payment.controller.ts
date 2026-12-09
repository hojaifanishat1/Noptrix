import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  getCustomerPayment,
  initiateCustomerPayment,
  listCustomerPayments,
} from "../../payments/payment.service";

const getUserId = (req: Request): string =>
  getAuthenticatedUserId(req);

const getPage = (value: unknown, fallback: number): number => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0
    ? Math.floor(parsed)
    : fallback;
};

export const mobileInitiatePaymentController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await initiateCustomerPayment({
      customerId: getUserId(req),
      orderId: req.body.orderId,
      method: req.body.method,
      idempotencyKey: req.header("Idempotency-Key") ?? "",
    });

    res.status(result.reused ? 200 : 201).json({
      success: true,
      data: result.payment,
      reused: result.reused,
      paymentRequired: result.payment !== null,
      paymentCompleted: result.payment === null,
      ...(result.payment === null
        ? {
            message:
              "Order paid successfully using Gift Card balance.",
          }
        : {}),
    });
  },
);

export const mobileListPaymentsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listCustomerPayments(
      getUserId(req),
      getPage(req.query.page, 1),
      getPage(req.query.limit, 20),
    );

    res.status(200).json({
      success: true,
      data: result.payments,
      pagination: result.pagination,
    });
  },
);

export const mobileGetPaymentController = asyncHandler(
  async (req: Request, res: Response) => {
    const transactionId = req.params.transactionId;

    if (
      typeof transactionId !== "string" ||
      !transactionId.trim()
    ) {
      throw new Error("Invalid payment transaction ID.");
    }

    const payment = await getCustomerPayment(
      getUserId(req),
      transactionId,
    );

    res.status(200).json({
      success: true,
      data: payment,
    });
  },
);
