import type { Request, Response } from "express";
import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  createReview,
  updateMyReview,
  deleteMyReview,
  getMyReviews,
  getProductReviews,
} from "../../reviews/review.service";
import {
  createReviewSchema,
  updateReviewSchema,
  reviewListQuerySchema,
} from "../../reviews/review.validator";

import {
  createRating,
  updateRating,
  deleteRating,
  getMyProductRating,
  getProductRatingSummary,
  listProductRatings,
} from "../../ratings/rating.service";
import {
  createRatingSchema,
  updateRatingSchema,
  ratingListQuerySchema,
} from "../../ratings/rating.validator";

import {
  createReturn,
  getCustomerReturn,
  listCustomerReturns,
  cancelCustomerReturn,
} from "../../returns/return.service";
import type { CreateReturnInput, ReturnListFilters } from "../../returns/return.types";
import {
  createReturnSchema,
  returnQuerySchema,
} from "../../returns/return.validator";

import {
  getCustomerRefund,
  listRefunds,
} from "../../refunds/refund.service";
import type { RefundListFilters } from "../../refunds/refund.types";
import { refundQuerySchema } from "../../refunds/refund.validator";

import {
  createTicket,
  listCustomerTickets,
  getTicket,
  replyToTicket,
  closeCustomerTicket,
} from "../../tickets/ticket.service";
import { TICKET_AUTHOR_TYPES } from "../../tickets/ticket.types";
import {
  createTicketSchema,
  ticketListQuerySchema,
  ticketMessageSchema,
} from "../../tickets/ticket.validator";

import {
  listFaqCategories,
  listPublicFaqs,
  getPublicFaq,
} from "../../faq/faq.service";
import { faqListQuerySchema } from "../../faq/faq.validator";

import { validateCoupon } from "../../coupons/coupon.service";
import { validateCouponSchema } from "../../coupons/coupon.validator";

import {
  getMyLoyaltyMembership,
  getLoyaltyProgram,
} from "../../loyalty/loyalty.service";

import {
  getMyRewardPointBalance,
  getMyRewardPointHistory,
} from "../../reward-points/reward-point.service";
import { rewardPointHistorySchema } from "../../reward-points/reward-point.validator";

const customerId = (req: Request): string => getAuthenticatedUserId(req);

const param = (req: Request, key: string): string => {
  const value = req.params[key];
  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }
  return value;
};

/* Reviews */
export const mobileCreateReview = asyncHandler(async (req: Request, res: Response) => {
  const input = createReviewSchema.parse(req.body);
  const result = await createReview(customerId(req), input);
  res.status(201).json({ success: true, message: "Review submitted for moderation.", data: result });
});

export const mobileUpdateReview = asyncHandler(async (req: Request, res: Response) => {
  const input = updateReviewSchema.parse(req.body);
  const result = await updateMyReview(customerId(req), param(req, "reviewId"), input);
  res.status(200).json({ success: true, data: result });
});

export const mobileDeleteReview = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteMyReview(customerId(req), param(req, "reviewId"));
  res.status(200).json({ success: true, data: result });
});

export const mobileGetMyReviews = asyncHandler(async (req: Request, res: Response) => {
  const query = reviewListQuerySchema.parse(req.query);
  const result = await getMyReviews(customerId(req), {
    page: query.page,
    limit: query.limit,
  });
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});

export const mobileGetProductReviews = asyncHandler(async (req: Request, res: Response) => {
  const query = reviewListQuerySchema.parse(req.query);
  const result = await getProductReviews(param(req, "productId"), {
    page: query.page,
    limit: query.limit,
    rating: query.rating,
  });
  res.status(200).json({ success: true, data: result.items, summary: result.summary, pagination: result.pagination });
});

/* Ratings */
export const mobileCreateRating = asyncHandler(async (req: Request, res: Response) => {
  const input = createRatingSchema.parse(req.body);
  const result = await createRating(customerId(req), input);
  res.status(201).json({ success: true, data: result });
});

export const mobileUpdateRating = asyncHandler(async (req: Request, res: Response) => {
  const input = updateRatingSchema.parse(req.body);
  const result = await updateRating(customerId(req), param(req, "ratingId"), input.value);
  res.status(200).json({ success: true, data: result });
});

export const mobileDeleteRating = asyncHandler(async (req: Request, res: Response) => {
  const result = await deleteRating(customerId(req), param(req, "ratingId"));
  res.status(200).json({ success: true, data: result });
});

export const mobileGetRatingSummary = asyncHandler(async (req: Request, res: Response) => {
  const result = await getProductRatingSummary(param(req, "productId"));
  res.status(200).json({ success: true, data: result });
});

export const mobileListProductRatings = asyncHandler(async (req: Request, res: Response) => {
  const query = ratingListQuerySchema.parse(req.query);
  const result = await listProductRatings(param(req, "productId"), query);
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});

export const mobileGetMyProductRating = asyncHandler(async (req: Request, res: Response) => {
  const result = await getMyProductRating(customerId(req), param(req, "productId"));
  res.status(200).json({ success: true, data: result });
});

/* Returns */
export const mobileCreateReturn = asyncHandler(async (req: Request, res: Response) => {
  const input = createReturnSchema.parse(req.body) as CreateReturnInput;
  const result = await createReturn(customerId(req), input);
  res.status(201).json({ success: true, message: "Return request submitted.", data: result });
});

export const mobileListReturns = asyncHandler(async (req: Request, res: Response) => {
  const query = returnQuerySchema.parse(req.query) as ReturnListFilters;
  const result = await listCustomerReturns(customerId(req), query);
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});

export const mobileGetReturn = asyncHandler(async (req: Request, res: Response) => {
  const result = await getCustomerReturn(customerId(req), param(req, "returnId"));
  res.status(200).json({ success: true, data: result });
});

export const mobileCancelReturn = asyncHandler(async (req: Request, res: Response) => {
  const result = await cancelCustomerReturn(customerId(req), param(req, "returnId"));
  res.status(200).json({ success: true, data: result });
});

/* Refund history: refund creation and processing remain controlled by existing workflows. */
export const mobileListRefunds = asyncHandler(async (req: Request, res: Response) => {
  const query = refundQuerySchema.parse(req.query) as RefundListFilters;
  const result = await listRefunds({ ...query, userId: customerId(req) });
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});

export const mobileGetRefund = asyncHandler(async (req: Request, res: Response) => {
  const result = await getCustomerRefund(customerId(req), param(req, "refundId"));
  res.status(200).json({ success: true, data: result });
});

/* Customer support */
export const mobileCreateTicket = asyncHandler(async (req: Request, res: Response) => {
  const input = createTicketSchema.parse(req.body);
  const result = await createTicket(customerId(req), input);
  res.status(201).json({ success: true, data: result });
});

export const mobileListTickets = asyncHandler(async (req: Request, res: Response) => {
  const query = ticketListQuerySchema.parse(req.query);
  const result = await listCustomerTickets(customerId(req), {
    page: query.page,
    limit: query.limit,
    status: query.status,
    priority: query.priority,
  });
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});

export const mobileGetTicket = asyncHandler(async (req: Request, res: Response) => {
  const result = await getTicket(param(req, "ticketId"), {
    id: customerId(req),
    type: TICKET_AUTHOR_TYPES.CUSTOMER,
  });
  res.status(200).json({ success: true, data: result });
});

export const mobileReplyTicket = asyncHandler(async (req: Request, res: Response) => {
  const input = ticketMessageSchema.parse(req.body);
  const result = await replyToTicket(
    param(req, "ticketId"),
    { id: customerId(req), type: TICKET_AUTHOR_TYPES.CUSTOMER },
    input.message,
  );
  res.status(201).json({ success: true, data: result });
});

export const mobileCloseTicket = asyncHandler(async (req: Request, res: Response) => {
  const result = await closeCustomerTicket(param(req, "ticketId"), customerId(req));
  res.status(200).json({ success: true, data: result });
});

/* FAQ */
export const mobileFaqCategories = asyncHandler(async (_req: Request, res: Response) => {
  const result = await listFaqCategories();
  res.status(200).json({ success: true, data: result });
});

export const mobileListFaqs = asyncHandler(async (req: Request, res: Response) => {
  const query = faqListQuerySchema.parse(req.query);
  const result = await listPublicFaqs(query);
  res.status(200).json({ success: true, data: result.data, pagination: result.pagination });
});

export const mobileGetFaq = asyncHandler(async (req: Request, res: Response) => {
  const result = await getPublicFaq(param(req, "faqId"));
  res.status(200).json({ success: true, data: result });
});

/* Coupon validation */
export const mobileValidateCoupon = asyncHandler(async (req: Request, res: Response) => {
  const input = validateCouponSchema.shape.body.parse(req.body);
  const result = await validateCoupon(input.code, input.subtotal);
  res.status(200).json({ success: true, data: result });
});

/* Loyalty and rewards */
export const mobileGetLoyaltyProgram = asyncHandler(async (_req: Request, res: Response) => {
  const result = await getLoyaltyProgram();
  res.status(200).json({ success: true, data: result });
});

export const mobileGetLoyaltyMembership = asyncHandler(async (req: Request, res: Response) => {
  const result = await getMyLoyaltyMembership(customerId(req));
  res.status(200).json({ success: true, data: result });
});

export const mobileGetRewardBalance = asyncHandler(async (req: Request, res: Response) => {
  const result = await getMyRewardPointBalance(customerId(req));
  res.status(200).json({ success: true, data: result });
});

export const mobileGetRewardHistory = asyncHandler(async (req: Request, res: Response) => {
  const query = rewardPointHistorySchema.parse(req.query);
  const result = await getMyRewardPointHistory(customerId(req), query);
  res.status(200).json({ success: true, data: result.items, pagination: result.pagination });
});
