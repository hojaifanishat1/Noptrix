import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import {
  addWishlistItem,
  archiveWishlist,
  clearWishlist,
  createWishlist,
  deleteWishlist,
  getOrCreateDefaultWishlist,
  getWishlist,
  listWishlists,
  removeWishlistItem,
  removeWishlistProduct,
  setDefaultWishlist,
  updateWishlist,
} from "../../wishlist/wishlist.service";

const getUserId = (req: Request): string =>
  getAuthenticatedUserId(req);

const getParam = (req: Request, key: string): string => {
  const value = req.params[key];

  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }

  return value;
};

export const mobileCreateWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await createWishlist(getUserId(req), req.body);

    res.status(201).json({
      success: true,
      message: "Wishlist created successfully.",
      data: wishlist,
    });
  },
);

export const mobileGetDefaultWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await getOrCreateDefaultWishlist(getUserId(req));

    res.status(200).json({
      success: true,
      message: "Default wishlist retrieved successfully.",
      data: wishlist,
    });
  },
);

export const mobileListWishlistsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listWishlists(getUserId(req), req.query as never);

    res.status(200).json({
      success: true,
      message: "Wishlists retrieved successfully.",
      data: result,
    });
  },
);

export const mobileGetWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await getWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
    );

    res.status(200).json({
      success: true,
      message: "Wishlist retrieved successfully.",
      data: wishlist,
    });
  },
);

export const mobileUpdateWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await updateWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Wishlist updated successfully.",
      data: wishlist,
    });
  },
);

export const mobileDeleteWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await deleteWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
    );

    res.status(200).json({
      success: true,
      message: "Wishlist deleted successfully.",
      data: result,
    });
  },
);

export const mobileAddWishlistItemController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await addWishlistItem(
      getUserId(req),
      getParam(req, "wishlistId"),
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Item added to wishlist successfully.",
      data: wishlist,
    });
  },
);

export const mobileRemoveWishlistItemController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await removeWishlistItem(
      getUserId(req),
      getParam(req, "wishlistId"),
      getParam(req, "itemId"),
    );

    res.status(200).json({
      success: true,
      message: "Item removed from wishlist successfully.",
      data: wishlist,
    });
  },
);

export const mobileRemoveWishlistProductController = asyncHandler(
  async (req: Request, res: Response) => {
    const variantId = req.params.variantId;

    const wishlist = await removeWishlistProduct(
      getUserId(req),
      getParam(req, "wishlistId"),
      getParam(req, "productId"),
      typeof variantId === "string" ? variantId : undefined,
    );

    res.status(200).json({
      success: true,
      message: "Product removed from wishlist successfully.",
      data: wishlist,
    });
  },
);

export const mobileClearWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await clearWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
    );

    res.status(200).json({
      success: true,
      message: "Wishlist cleared successfully.",
      data: wishlist,
    });
  },
);

export const mobileArchiveWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await archiveWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
    );

    res.status(200).json({
      success: true,
      message: "Wishlist archived successfully.",
      data: wishlist,
    });
  },
);

export const mobileSetDefaultWishlistController = asyncHandler(
  async (req: Request, res: Response) => {
    const wishlist = await setDefaultWishlist(
      getUserId(req),
      getParam(req, "wishlistId"),
    );

    res.status(200).json({
      success: true,
      message: "Default wishlist updated successfully.",
      data: wishlist,
    });
  },
);
