import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  requireCustomerByUserId,
  updateCustomer,
} from "../../customers/customer.service";

import { findUserById, updateUser } from "../../users/user.service";
import { updateUserSchema } from "../../users/user.validator";
import { uploadBufferToCloudinary } from "../../../services/cloudinary.service";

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
    const userId = getUserId(req);
    const customer = await requireCustomerByUserId(userId);
    const user = await findUserById(userId);

    if (!user) {
      throw ApiError.notFound("User not found.", {
        code: "USER_NOT_FOUND",
      });
    }

    res.status(200).json({
      success: true,
      message: "Customer profile retrieved successfully.",
      data: {
        ...customer.toObject(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
      },
    });
  },
);

export const mobileUpdateProfileController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getUserId(req);

    const userBody = {
      ...(req.body.name !== undefined && { name: req.body.name }),
      ...(req.body.email !== undefined && { email: req.body.email }),
      ...(req.body.phone !== undefined && { phone: req.body.phone }),
    };

    const customerBody = {
      ...(req.body.dateOfBirth !== undefined && {
        dateOfBirth: req.body.dateOfBirth,
      }),
      ...(req.body.gender !== undefined && { gender: req.body.gender }),
    };

    const userInput =
      Object.keys(userBody).length > 0
        ? updateUserSchema.parse(userBody)
        : undefined;

    const customerInput =
      Object.keys(customerBody).length > 0
        ? updateCustomerSchema.parse(customerBody)
        : undefined;

    if (!userInput && !customerInput) {
      throw ApiError.badRequest("At least one profile field is required.", {
        code: "PROFILE_UPDATE_EMPTY",
      });
    }

    const user = userInput ? await updateUser(userId, userInput) : await findUserById(userId);

    if (!user) {
      throw ApiError.notFound("User not found.", {
        code: "USER_NOT_FOUND",
      });
    }

    const customer = await requireCustomerByUserId(userId);

    const updatedCustomer =
      customerInput
        ? await updateCustomer(customer._id.toString(), customerInput)
        : customer;

    res.status(200).json({
      success: true,
      message: "Customer profile updated successfully.",
      data: {
        ...updatedCustomer.toObject(),
        name: user.name,
        email: user.email,
        phone: user.phone,
        isEmailVerified: user.isEmailVerified,
        isPhoneVerified: user.isPhoneVerified,
      },
    });
  },
);

export const mobileUploadProfileAvatarController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = getUserId(req);
    const file = req.file;

    if (!file) {
      throw ApiError.badRequest("Please select a profile image.", {
        code: "PROFILE_IMAGE_REQUIRED",
      });
    }

    const customer = await requireCustomerByUserId(userId);

    const uploaded = await uploadBufferToCloudinary(
      {
        buffer: file.buffer,
        filename: file.originalname,
        mimeType: file.mimetype,
      },
      {
        folder: "noptrix/customer-avatars",
        resourceType: "image",
        overwrite: true,
        transformation: [
          { width: 512, height: 512, crop: "fill", gravity: "face" },
          { quality: "auto", fetch_format: "auto" },
        ],
        tags: ["customer-avatar"],
      },
    );

    const updatedCustomer = await updateCustomer(
      customer._id.toString(),
      { avatar: uploaded.secureUrl },
    );

    const user = await findUserById(userId);

    res.status(200).json({
      success: true,
      message: "Profile photo uploaded successfully.",
      data: {
        ...updatedCustomer.toObject(),
        name: user?.name,
        email: user?.email,
        phone: user?.phone,
        isEmailVerified: user?.isEmailVerified,
        isPhoneVerified: user?.isPhoneVerified,
      },
    });
  },
);
