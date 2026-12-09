import { Types } from "mongoose";
import type { Request, Response } from "express";

import { OrderModel } from "../../orders/order.model";
import { Tracking } from "../../tracking/tracking.model";
import { TrackingEvent } from "../../tracking/tracking-event.model";

import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";
import { ApiError } from "../../../utils/ApiError";
import { asyncHandler } from "../../../utils/asyncHandler";

const getOrderId = (req: Request): string => {
  const orderId = req.params.orderId;

  if (
    typeof orderId !== "string" ||
    !Types.ObjectId.isValid(orderId)
  ) {
    throw ApiError.badRequest("Invalid order ID.");
  }

  return orderId;
};

export const mobileGetOrderTrackingController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getAuthenticatedUserId(req);
    const orderId = getOrderId(req);

    const order = await OrderModel.findOne({
      _id: orderId,
      userId,
    })
      .select("_id orderNumber status fulfillmentStatus")
      .lean();

    if (!order) {
      throw ApiError.notFound("Order not found.");
    }

    const tracking = await Tracking.findOne({
      orderId: order._id,
    })
      .populate("riderId", "name phone")
      .lean();

    if (!tracking) {
      res.status(200).json({
        success: true,
        message: "Tracking is not available for this order yet.",
        data: {
          order,
          tracking: null,
          timeline: [],
        },
      });
      return;
    }

    const events = await TrackingEvent.find({
      trackingId: tracking._id,
      orderId: order._id,
    })
      .select("type status latitude longitude address message createdAt")
      .sort({ createdAt: 1 })
      .lean();

    const populatedRider = tracking.riderId as unknown as
      | { name?: string | null; phone?: string | null }
      | null;

    const rider =
      populatedRider && typeof populatedRider === "object"
        ? {
            name: populatedRider.name ?? null,
            phone: populatedRider.phone ?? null,
          }
        : null;

    res.status(200).json({
      success: true,
      message: "Order tracking retrieved successfully.",
      data: {
        order,
        tracking: {
          status: tracking.status,
          currentLatitude: tracking.currentLatitude ?? null,
          currentLongitude: tracking.currentLongitude ?? null,
          currentAddress: tracking.currentAddress ?? null,
          lastLocationAt: tracking.lastLocationAt ?? null,
          estimatedDeliveryAt: tracking.estimatedDeliveryAt ?? null,
          deliveredAt: tracking.deliveredAt ?? null,
          failedAt: tracking.failedAt ?? null,
          failureReason: tracking.failureReason ?? null,
          cancelledAt: tracking.cancelledAt ?? null,
          cancellationReason: tracking.cancellationReason ?? null,
          rider,
        },
        timeline: events,
      },
    });
  },
);
