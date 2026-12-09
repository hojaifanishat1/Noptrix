import type { Request, Response } from "express";

import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";
import { ApiError } from "../../../utils/ApiError";
import { asyncHandler } from "../../../utils/asyncHandler";

import {
  createCancellation,
  getCustomerCancellation,
  listCustomerCancellations,
} from "../../cancellations/cancellation.service";

import type { CreateCancellationBody } from "../../cancellations/cancellation.validator";

const getUserId = (req: Request): string =>
  getAuthenticatedUserId(req);

const getParam = (req: Request, key: string): string => {
  const value = req.params[key];

  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }

  return value;
};

export const mobileCreateCancellationController = asyncHandler(
  async (req: Request, res: Response) => {
    const cancellation = await createCancellation(
      getUserId(req),
      req.body as CreateCancellationBody,
    );

    res.status(201).json({
      success: true,
      message: "Cancellation request submitted successfully.",
      data: cancellation,
    });
  },
);

export const mobileListCancellationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listCustomerCancellations(
      getUserId(req),
      req.query as never,
    );

    res.status(200).json({
      success: true,
      message: "Cancellation requests retrieved successfully.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const mobileGetCancellationController = asyncHandler(
  async (req: Request, res: Response) => {
    const cancellation = await getCustomerCancellation(
      getUserId(req),
      getParam(req, "cancellationId"),
    );

    res.status(200).json({
      success: true,
      message: "Cancellation request retrieved successfully.",
      data: cancellation,
    });
  },
);
