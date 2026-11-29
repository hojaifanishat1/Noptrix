import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import {
  sellerOrdersAdminQuerySchema,
  sellerReviewsAdminQuerySchema,
  sellerPerformanceParamsSchema,
} from "./seller-management.admin.validator";
import {
  getSellerPerformance,
  listSellerOrdersAdmin,
  listSellerReviewsAdmin,
} from "./seller-management.admin.service";

export const listSellerOrdersAdminController = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = sellerOrdersAdminQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw ApiError.badRequest("Invalid seller order filters.", {
        details: parsed.error.issues,
      });
    }

    const result = await listSellerOrdersAdmin(parsed.data);
    res.status(200).json({
      success: true,
      message: "Seller orders retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const listSellerReviewsAdminController = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = sellerReviewsAdminQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      throw ApiError.badRequest("Invalid seller review filters.", {
        details: parsed.error.issues,
      });
    }

    const result = await listSellerReviewsAdmin(parsed.data);
    res.status(200).json({
      success: true,
      message: "Seller reviews retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const getSellerPerformanceAdminController = asyncHandler(
  async (req: Request, res: Response) => {
    const parsed = sellerPerformanceParamsSchema.safeParse(req.params);
    if (!parsed.success) {
      throw ApiError.badRequest("Invalid seller ID.", {
        details: parsed.error.issues,
      });
    }

    const result = await getSellerPerformance(parsed.data.sellerId);
    res.status(200).json({
      success: true,
      message: "Seller performance retrieved successfully.",
      data: result,
    });
  },
);
