import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import * as addressService from "../../addresses/address.service";

const getUserId = (req: Request): string =>
  getAuthenticatedUserId(req);

const getAddressId = (req: Request): string => {
  const id = req.params.id;

  if (typeof id !== "string" || !id.trim()) {
    throw ApiError.badRequest("Invalid address ID.");
  }

  return id;
};

export const mobileCreateAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await addressService.createAddress(
      getUserId(req),
      req.body,
    );

    res.status(201).json({
      success: true,
      message: "Address created successfully.",
      data: address,
    });
  },
);

export const mobileListAddressesController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await addressService.listAddresses(
      getUserId(req),
      req.query as never,
    );

    res.status(200).json({
      success: true,
      message: "Addresses retrieved successfully.",
      data: result.addresses,
      pagination: result.pagination,
    });
  },
);

export const mobileGetDefaultAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await addressService.getDefaultAddress(getUserId(req));

    res.status(200).json({
      success: true,
      message: "Default address retrieved successfully.",
      data: address,
    });
  },
);

export const mobileGetAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await addressService.getAddressById(
      getUserId(req),
      getAddressId(req),
    );

    res.status(200).json({
      success: true,
      message: "Address retrieved successfully.",
      data: address,
    });
  },
);

export const mobileUpdateAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await addressService.updateAddress(
      getUserId(req),
      getAddressId(req),
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Address updated successfully.",
      data: address,
    });
  },
);

export const mobileSetDefaultAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const address = await addressService.setDefaultAddress(
      getUserId(req),
      getAddressId(req),
    );

    res.status(200).json({
      success: true,
      message: "Default address updated successfully.",
      data: address,
    });
  },
);

export const mobileDeleteAddressController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await addressService.deleteAddress(
      getUserId(req),
      getAddressId(req),
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  },
);
