import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  cancelCheckout,
  createCheckout,
  getCheckout,
  getCheckoutByToken,
  listCheckouts,
} from "../../checkout/checkout.service";

import type { CreateCheckoutInput } from "../../checkout/checkout.validator";

const getUserId = (req: Request): string => getAuthenticatedUserId(req);

const getParam = (req: Request, key: string): string => {
  const value = req.params[key];

  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }

  return value;
};

export const mobileCreateCheckoutController = asyncHandler(
  async (req: Request, res: Response) => {
    const checkout = await createCheckout(
      getUserId(req),
      req.body as CreateCheckoutInput,
    );

    res.status(201).json({
      success: true,
      message: "Checkout created successfully.",
      data: checkout,
    });
  },
);

export const mobileListCheckoutsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listCheckouts(getUserId(req), req.query as never);

    res.status(200).json({
      success: true,
      message: "Checkouts retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const mobileGetCheckoutController = asyncHandler(
  async (req: Request, res: Response) => {
    const checkout = await getCheckout(
      getUserId(req),
      getParam(req, "checkoutId"),
    );

    res.status(200).json({
      success: true,
      message: "Checkout retrieved successfully.",
      data: checkout,
    });
  },
);

export const mobileGetCheckoutByTokenController = asyncHandler(
  async (req: Request, res: Response) => {
    const checkout = await getCheckoutByToken(
      getUserId(req),
      getParam(req, "checkoutToken"),
    );

    res.status(200).json({
      success: true,
      message: "Checkout retrieved successfully.",
      data: checkout,
    });
  },
);

export const mobileCancelCheckoutController = asyncHandler(
  async (req: Request, res: Response) => {
    const checkout = await cancelCheckout(
      getUserId(req),
      getParam(req, "checkoutId"),
    );

    res.status(200).json({
      success: true,
      message: "Checkout cancelled successfully.",
      data: checkout,
    });
  },
);
