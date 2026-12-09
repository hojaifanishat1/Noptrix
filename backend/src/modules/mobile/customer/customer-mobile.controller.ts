import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";
import { ApiError } from "../../../utils/ApiError";
import { getAuthenticatedUserId } from "../../../middlewares/auth.middleware";

import { listPublicProductsController, getProductBySlugController } from "../../products/product.controller";
import { listActiveCategoriesController, getCategoryBySlugController } from "../../categories/category.controller";

import {
  getCart,
  addCartItem,
  updateCartItem,
  removeCartItem,
  removeCartProduct,
  clearCart,
  refreshCartPrices,
} from "../../cart/cart.service";

import {
  createOrderFromCheckout,
  getCustomerOrder,
  listCustomerOrders,
} from "../../orders/order.service";

import {
  mobileGetProfileController,
  mobileUpdateProfileController,
} from "./customer-mobile.profile.controller";

const userId = (req: Request): string => getAuthenticatedUserId(req);

const param = (req: Request, key: string): string => {
  const value = req.params[key];
  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`Invalid ${key}.`);
  }
  return value;
};

export const mobileGetCartController = asyncHandler(async (req: Request, res: Response) => {
  const data = await getCart(userId(req));
  res.status(200).json({ success: true, message: "Cart retrieved successfully.", data });
});

export const mobileAddCartItemController = asyncHandler(async (req: Request, res: Response) => {
  const data = await addCartItem(userId(req), req.body);
  res.status(200).json({ success: true, message: "Item added to cart.", data });
});

export const mobileUpdateCartItemController = asyncHandler(async (req: Request, res: Response) => {
  const data = await updateCartItem(userId(req), param(req, "itemId"), req.body.quantity);
  res.status(200).json({ success: true, message: "Cart item updated.", data });
});

export const mobileRemoveCartItemController = asyncHandler(async (req: Request, res: Response) => {
  const data = await removeCartItem(userId(req), param(req, "itemId"));
  res.status(200).json({ success: true, message: "Cart item removed.", data });
});

export const mobileRemoveCartProductController = asyncHandler(async (req: Request, res: Response) => {
  const variantId = req.params.variantId;
  const data = await removeCartProduct(
    userId(req),
    param(req, "productId"),
    typeof variantId === "string" ? variantId : undefined,
  );
  res.status(200).json({ success: true, message: "Product removed from cart.", data });
});

export const mobileClearCartController = asyncHandler(async (req: Request, res: Response) => {
  const data = await clearCart(userId(req));
  res.status(200).json({ success: true, message: "Cart cleared.", data });
});

export const mobileRefreshCartController = asyncHandler(async (req: Request, res: Response) => {
  const data = await refreshCartPrices(userId(req));
  res.status(200).json({ success: true, message: "Cart prices refreshed.", data });
});

export const mobileCreateOrderController = asyncHandler(async (req: Request, res: Response) => {
  const data = await createOrderFromCheckout(userId(req), req.body.checkoutId);
  res.status(201).json({ success: true, message: "Order created successfully.", data });
});

export const mobileListOrdersController = asyncHandler(async (req: Request, res: Response) => {
  const data = await listCustomerOrders(userId(req), req.query as never);
  res.status(200).json({
    success: true,
    message: "Orders retrieved successfully.",
    data: data.items,
    pagination: data.pagination,
  });
});

export const mobileGetOrderController = asyncHandler(async (req: Request, res: Response) => {
  const data = await getCustomerOrder(userId(req), param(req, "orderId"));
  res.status(200).json({ success: true, message: "Order retrieved successfully.", data });
});

export {
  listPublicProductsController as mobileListProductsController,
  getProductBySlugController as mobileGetProductBySlugController,
  listActiveCategoriesController as mobileListCategoriesController,
  getCategoryBySlugController as mobileGetCategoryBySlugController,
};
