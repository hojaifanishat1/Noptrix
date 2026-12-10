import mongoose, { Types } from "mongoose";

import { ApiError } from "../../utils/ApiError";
import OrderModel from "../orders/order.model";
import { Seller } from "../sellers/seller.model";
import COD from "../cod/cod.model";
import { SellerPayoutModel } from "./sellerPayout.model";
import { SellerPayoutAdjustmentModel } from "./sellerPayoutAdjustment.model";
import {
  notifyAuthorizedAdministrators,
  notifyRecipientOfBusinessEvent,
} from "../notifications/notification-events.service";
import { NOTIFICATION_TYPES } from "../notifications/notification.types";

import type {
  SellerPayoutQuery,
  UpdateSellerPayoutStatusInput,
} from "./sellerPayout.validator";

const roundMoney = (value: number) =>
  Math.round((value + Number.EPSILON) * 100) / 100;

const validId = (value: string) => {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest("Invalid MongoDB ObjectId.");
  }
  return new Types.ObjectId(value);
};

export const generateSellerPayouts = async (sellerId?: string) => {
  const orders = await OrderModel.find({
    status: "DELIVERED",
    paymentStatus: "PAID",
    ...(sellerId ? { "items.sellerId": validId(sellerId) } : {}),
  }).lean();

  let created = 0;
  let skipped = 0;

  for (const order of orders) {
    if (order.paymentMethod.trim().toLowerCase() === "cod") {
      const codRecord = await COD.findOne({
        orderId: order._id,
        status: "REMITTED",
      }).lean();

      if (!codRecord) {
        skipped++;
        continue;
      }
    }

    const sellerTotals = new Map<
      string,
      { grossAmount: number; currency: string }
    >();

    for (const item of order.items) {
      if (!item.sellerId) continue;

      const fulfilledQuantity = item.fulfilledQuantity ?? item.quantity;
      const returnedQuantity = item.returnedQuantity ?? 0;
      const payableQuantity = Math.max(
        0,
        fulfilledQuantity - returnedQuantity,
      );

      if (payableQuantity === 0) continue;

      const payableGross = roundMoney(
        (item.lineTotal / item.quantity) * payableQuantity,
      );

      if (payableGross <= 0) continue;

      const id = item.sellerId.toString();
      const current = sellerTotals.get(id);

      if (current && current.currency !== item.currency.toUpperCase()) {
        throw ApiError.badRequest(
          `Order ${order.orderNumber} has mixed currencies for one seller.`,
        );
      }

      sellerTotals.set(id, {
        grossAmount: roundMoney(
          (current?.grossAmount ?? 0) + payableGross,
        ),
        currency: item.currency.toUpperCase(),
      });
    }

    for (const [id, totals] of sellerTotals) {
      const seller = await Seller.findById(id)
        .select("commissionRate status onboardingStatus")
        .lean();

      if (
        !seller ||
        seller.status !== "ACTIVE" ||
        seller.onboardingStatus !== "COMPLETED" ||
        typeof seller.commissionRate !== "number"
      ) {
        skipped++;
        continue;
      }

      const exists = await SellerPayoutModel.exists({
        sellerId: seller._id,
        orderId: order._id,
      });

      if (exists) {
        skipped++;
        continue;
      }

      const commissionAmount = roundMoney(
        (totals.grossAmount * seller.commissionRate) / 100,
      );

      const baseNetAmount = roundMoney(
        totals.grossAmount - commissionAmount,
      );

      const session = await mongoose.startSession();
      let payoutCreated = false;

      try {
        await session.withTransaction(async () => {
          const duplicate = await SellerPayoutModel.findOne({
            sellerId: seller._id,
            orderId: order._id,
          }).session(session);

          if (duplicate) return;

          const adjustments = await SellerPayoutAdjustmentModel.find({
            sellerId: seller._id,
            currency: totals.currency,
            status: { $in: ["OPEN", "PARTIALLY_APPLIED"] },
            remainingAmount: { $gt: 0 },
          })
            .sort({ createdAt: 1, _id: 1 })
            .session(session);

          let amountAvailable = baseNetAmount;
          let adjustmentAmount = 0;

          const allocations: Array<{
            adjustment: (typeof adjustments)[number];
            applied: number;
          }> = [];

          for (const adjustment of adjustments) {
            if (amountAvailable <= 0) break;

            const applied = roundMoney(
              Math.min(amountAvailable, adjustment.remainingAmount),
            );

            if (applied <= 0) continue;

            amountAvailable = roundMoney(amountAvailable - applied);
            adjustmentAmount = roundMoney(adjustmentAmount + applied);
            allocations.push({ adjustment, applied });
          }

          const [payout] = await SellerPayoutModel.create(
            [{
              sellerId: seller._id,
              orderId: order._id,
              orderNumber: order.orderNumber,
              currency: totals.currency,
              grossAmount: totals.grossAmount,
              commissionRate: seller.commissionRate,
              commissionAmount,
              adjustmentAmount,
              netAmount: roundMoney(Math.max(0, baseNetAmount - adjustmentAmount)),
              status: "PENDING",
            }],
            { session },
          );

          for (const allocation of allocations) {
            const adjustment = allocation.adjustment;
            adjustment.remainingAmount = roundMoney(
              adjustment.remainingAmount - allocation.applied,
            );
            adjustment.appliedAmount = roundMoney(
              adjustment.appliedAmount + allocation.applied,
            );
            adjustment.lastAppliedPayoutId = payout._id;
            adjustment.status =
              adjustment.remainingAmount <= 0
                ? "APPLIED"
                : "PARTIALLY_APPLIED";

            await adjustment.save({ session });
          }

          payoutCreated = true;
        });

        if (payoutCreated) created++;
        else skipped++;
      } catch (error) {
        if (
          error &&
          typeof error === "object" &&
          "code" in error &&
          error.code === 11000
        ) {
          skipped++;
          continue;
        }
        throw error;
      } finally {
        await session.endSession();
      }
    }
  }

  return { scanned: orders.length, created, skipped };
};

export const listSellerPayouts = async (
  filters: SellerPayoutQuery,
) => {
  const page = filters.page ?? 1;
  const limit = filters.limit ?? 20;

  const query: Record<string, unknown> = {};

  if (filters.status) query.status = filters.status;
  if (filters.sellerId) query.sellerId = validId(filters.sellerId);
  if (filters.currency) query.currency = filters.currency;

  if (filters.from || filters.to) {
    const createdAt: Record<string, Date> = {};
    if (filters.from) createdAt.$gte = new Date(filters.from);
    if (filters.to) createdAt.$lte = new Date(filters.to);
    query.createdAt = createdAt;
  }

  const [items, total, summary] = await Promise.all([
    SellerPayoutModel.find(query)
      .populate("sellerId", "sellerCode businessName email")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    SellerPayoutModel.countDocuments(query),
    SellerPayoutModel.aggregate([
      { $match: query },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          grossAmount: { $sum: "$grossAmount" },
          commissionAmount: { $sum: "$commissionAmount" },
          netAmount: { $sum: "$netAmount" },
        },
      },
    ]),
  ]);

  return {
    items,
    summary,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
};

export const updateSellerPayoutStatus = async (
  payoutId: string,
  actorId: string,
  input: UpdateSellerPayoutStatusInput,
) => {
  const payout = await SellerPayoutModel.findById(validId(payoutId));

  if (!payout) throw ApiError.notFound("Seller payout not found.");

  if (input.status === "APPROVED") {
    if (payout.status !== "PENDING") {
      throw ApiError.badRequest("Only pending payouts can be approved.");
    }

    payout.status = "APPROVED";
    payout.approvedAt = new Date();
    payout.approvedBy = validId(actorId);
  } else if (input.status === "PAID") {
    if (payout.status !== "APPROVED") {
      throw ApiError.badRequest("Only approved payouts can be marked paid.");
    }

    if (!input.paymentReference) {
      throw ApiError.badRequest("Payment reference is required.");
    }

    payout.status = "PAID";
    payout.paidAt = new Date();
    payout.paidBy = validId(actorId);
    payout.paymentReference = input.paymentReference;
  } else if (input.status === "CANCELLED") {
    if (payout.status !== "PENDING" && payout.status !== "APPROVED") {
      throw ApiError.badRequest(
        "Only pending or approved payouts can be cancelled.",
      );
    }

    payout.status = "CANCELLED";
  }

  if (input.notes !== undefined) payout.notes = input.notes;

  await payout.save();
  const notificationContent = {
    type: NOTIFICATION_TYPES.SELLER_PAYOUT,
    title: "Seller payout updated",
    message: `Payout for order ${payout.orderNumber} is now ${payout.status.toLowerCase()}.`,
    entityType: "seller-payout",
    entityId: payout._id.toString(),
    targetUrl: "/seller-panel/payouts",
    metadata: {
      entityId: payout._id.toString(),
      status: payout.status,
      orderId: payout.orderId.toString(),
      actionUrl: "/seller-panel/payouts",
    },
  } as const;
  await Promise.all([
    notifyRecipientOfBusinessEvent(payout.sellerId, notificationContent),
    notifyAuthorizedAdministrators(["seller_payouts.read"], {
      ...notificationContent,
      targetUrl: "/admin/seller-payouts",
      metadata: {
        ...notificationContent.metadata,
        actionUrl: "/admin/seller-payouts",
      },
    }),
  ]);
  return payout;
};
