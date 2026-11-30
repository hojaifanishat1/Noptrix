import mongoose from "mongoose";

import { ApiError } from "../../utils/ApiError";
import { OrderModel } from "../orders/order.model";
import { redeemGiftCardBalance } from "./gift-card.service";

/**
 * Mark an online order paid and redeem its Gift Card in one DB transaction.
 * Safe for repeated calls: the ledger prevents duplicate redemption.
 */
export async function completePaidOrderWithGiftCard(
  orderId: string,
): Promise<void> {
  const session = await mongoose.startSession();

  try {
    await session.withTransaction(async () => {
      const order = await OrderModel.findById(orderId).session(session);

      if (!order) {
        throw ApiError.notFound("Order not found while completing payment.");
      }

      if (
        order.paymentStatus === "REFUNDED" ||
        order.paymentStatus === "PARTIALLY_REFUNDED"
      ) {
        throw ApiError.badRequest(
          "A refunded order cannot be marked as newly paid.",
        );
      }

      const giftCardAmount = Math.round(
        Number(order.giftCardAmount ?? 0) * 100,
      ) / 100;

      if (!Number.isFinite(giftCardAmount) || giftCardAmount < 0) {
        throw ApiError.badRequest("Invalid Gift Card amount on order.");
      }

      if (giftCardAmount > 0 && !order.giftCardRedeemedAt) {
        if (!order.giftCardCode) {
          throw ApiError.badRequest(
            "Gift Card code is missing from the order.",
          );
        }

        await redeemGiftCardBalance(
          {
            code: order.giftCardCode,
            amount: giftCardAmount,
            currency: order.totals.currency,
            customerId: order.userId.toString(),
            orderId: order._id.toString(),
          },
          session,
        );

        order.giftCardRedeemedAt = new Date();
      }

      order.paymentStatus = "PAID";
      await order.save({ session });
    });
  } finally {
    await session.endSession();
  }
}
