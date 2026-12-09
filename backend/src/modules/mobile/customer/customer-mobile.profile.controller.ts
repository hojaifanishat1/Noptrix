import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  requireCustomerByUserId,
  updateCustomer,
} from "../../customers/customer.service";

import { updateCustomerSchema } from "../../customers/customer.validator";

const getUserId = (req: Request): string => {
  const id = getAuthenticatedUserId(req);

  if (!id) {
    throw ApiError.unauthorized("Authentication required.", {
      code: "AUTHENTICATION_REQUIRED",
    });
  }

  return id;
};

export const mobileGetProfileController = asyncHandler(
  async (req: Request, res: Response) => {
    const customer = await requireCustomerByUserId(getUserId(req));

    res.status(200).json({
      success: true,
      message: "Customer profile retrieved successfully.",
      data: customer.toObject(),
    });
  },
);

export const mobileUpdateProfileController = asyncHandler(
  async (req: Request, res: Response) => {
    const input = updateCustomerSchema.parse(req.body);
    const customer = await requireCustomerByUserId(getUserId(req));

    const updatedCustomer = await updateCustomer(
      customer._id.toString(),
      input,
    );

    res.status(200).json({
      success: true,
      message: "Customer profile updated successfully.",
      data: updatedCustomer.toObject(),
    });
  },
);
