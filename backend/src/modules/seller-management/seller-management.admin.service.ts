import { Types } from "mongoose";
import { OrderModel } from "../orders/order.model";
import { Seller } from "../sellers/seller.model";
import ProductModel from "../products/product.model";
import ReviewModel from "../reviews/review.model";
import { SellerPayoutModel } from "../seller-payouts/sellerPayout.model";
import { ApiError } from "../../utils/ApiError";
import type {
  SellerOrdersAdminQuery,
  SellerReviewsAdminQuery,
} from "./seller-management.admin.validator";

const escapeRegex = (value: string) =>
  value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function validId(value: string) {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest("Invalid seller ID.");
  }
  return new Types.ObjectId(value);
}

export async function listSellerOrdersAdmin(filters: SellerOrdersAdminQuery) {
  const page = filters.page;
  const limit = filters.limit;
  const query: Record<string, unknown> = {};
  const and: Record<string, unknown>[] = [];

  if (filters.status) query.status = filters.status;
  if (filters.paymentStatus) query.paymentStatus = filters.paymentStatus;

  if (filters.sellerId) {
    and.push({ "items.sellerId": validId(filters.sellerId) });
  }

  if (filters.search) {
    const regex = { $regex: escapeRegex(filters.search), $options: "i" };
    and.push({
      $or: [
        { orderNumber: regex },
        { "shippingAddress.fullName": regex },
        { "shippingAddress.phone": regex },
        { "items.productName": regex },
      ],
    });
  }

  if (and.length) query.$and = and;

  const [items, total] = await Promise.all([
    OrderModel.find(query)
      .select("-__v")
      .populate("items.sellerId", "sellerCode businessName email")
      .sort({
        createdAt: filters.sort === "oldest" ? 1 : -1,
        _id: filters.sort === "oldest" ? 1 : -1,
      })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    OrderModel.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function listSellerReviewsAdmin(filters: SellerReviewsAdminQuery) {
  const query: Record<string, unknown> = {};

  if (filters.status) query.status = filters.status;
  if (filters.rating !== undefined) query.rating = filters.rating;

  if (filters.sellerId) {
    const sellerId = validId(filters.sellerId);
    const productIds = await ProductModel.find({ sellerId }).distinct("_id");

    if (!productIds.length) {
      return {
        items: [],
        pagination: {
          page: filters.page,
          limit: filters.limit,
          total: 0,
          totalPages: 0,
          hasNextPage: false,
          hasPreviousPage: false,
        },
      };
    }

    query.productId = { $in: productIds };
  }

  const [items, total] = await Promise.all([
    ReviewModel.find(query)
      .populate("productId", "name slug sellerId")
      .populate("userId", "name email")
      .sort({ createdAt: -1 })
      .skip((filters.page - 1) * filters.limit)
      .limit(filters.limit)
      .lean(),
    ReviewModel.countDocuments(query),
  ]);

  return {
    items,
    pagination: {
      page: filters.page,
      limit: filters.limit,
      total,
      totalPages: Math.ceil(total / filters.limit),
      hasNextPage: filters.page * filters.limit < total,
      hasPreviousPage: filters.page > 1,
    },
  };
}

export async function getSellerPerformance(sellerIdInput: string) {
  const sellerId = validId(sellerIdInput);

  const seller = await Seller.findById(sellerId)
    .select("-password -failedLoginAttempts -lockUntil")
    .lean();

  if (!seller) throw ApiError.notFound("Seller not found.");

  const [
    productStats,
    orderStats,
    reviewStats,
    payoutStats,
  ] = await Promise.all([
    ProductModel.aggregate([
      { $match: { sellerId } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),

    OrderModel.aggregate([
      { $unwind: "$items" },
      { $match: { "items.sellerId": sellerId } },
      {
        $group: {
          _id: {
            status: "$status",
            paymentStatus: "$paymentStatus",
            currency: "$items.currency",
          },
          orderIds: { $addToSet: "$_id" },
          units: { $sum: "$items.quantity" },
          grossAmount: { $sum: "$items.lineTotal" },
        },
      },
    ]),

    ReviewModel.aggregate([
      {
        $lookup: {
          from: "products",
          localField: "productId",
          foreignField: "_id",
          as: "product",
        },
      },
      { $unwind: "$product" },
      { $match: { "product.sellerId": sellerId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          averageRating: { $avg: "$rating" },
        },
      },
    ]),

    SellerPayoutModel.aggregate([
      { $match: { sellerId } },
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

  const totalOrders = orderStats.reduce(
    (sum: number, row: { orderIds: unknown[] }) => sum + row.orderIds.length,
    0,
  );

  const totalUnits = orderStats.reduce(
    (sum: number, row: { units: number }) => sum + row.units,
    0,
  );

  const paidGrossAmount = orderStats
    .filter((row: { _id: { paymentStatus: string } }) =>
      ["PAID", "PARTIALLY_REFUNDED"].includes(row._id.paymentStatus),
    )
    .reduce(
      (sum: number, row: { grossAmount: number }) => sum + row.grossAmount,
      0,
    );

  const reviewCount = reviewStats.reduce(
    (sum: number, row: { count: number }) => sum + row.count,
    0,
  );

  const approvedReviews = reviewStats.filter(
    (row: { _id: string }) => row._id === "APPROVED",
  );

  const approvedReviewCount = approvedReviews.reduce(
    (sum: number, row: { count: number }) => sum + row.count,
    0,
  );

  const approvedRatingTotal = approvedReviews.reduce(
    (sum: number, row: { count: number; averageRating: number }) =>
      sum + row.count * row.averageRating,
    0,
  );

  return {
    seller,
    summary: {
      totalOrders,
      totalUnits,
      paidGrossAmount,
      reviewCount,
      approvedReviewCount,
      averageApprovedRating: approvedReviewCount
        ? approvedRatingTotal / approvedReviewCount
        : 0,
    },
    productStats,
    orderStats,
    reviewStats,
    payoutStats,
  };
}
