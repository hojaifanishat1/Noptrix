import { Router } from "express";

import {
  mobileCreateReview, mobileUpdateReview, mobileDeleteReview,
  mobileGetMyReviews, mobileGetProductReviews,
  mobileCreateRating, mobileUpdateRating, mobileDeleteRating,
  mobileGetRatingSummary, mobileListProductRatings, mobileGetMyProductRating,
  mobileCreateReturn, mobileListReturns, mobileGetReturn, mobileCancelReturn,
  mobileListRefunds, mobileGetRefund,
  mobileCreateTicket, mobileListTickets, mobileGetTicket,
  mobileReplyTicket, mobileCloseTicket,
  mobileFaqCategories, mobileListFaqs, mobileGetFaq,
  mobileValidateCoupon, mobileGetLoyaltyProgram, mobileGetLoyaltyMembership,
  mobileGetRewardBalance, mobileGetRewardHistory,
} from "./customer-mobile.commerce.controller";

import {
  mobileGetOrderTrackingController,
} from "./customer-mobile.tracking.controller";


import { authenticate } from "../../../middlewares/auth.middleware";
import { uploadSingleImage } from "../../../middlewares/upload.middleware";
import { validate } from "../../../middlewares/validation.middleware";

import {
  mobileGetCartController,
  mobileAddCartItemController,
  mobileUpdateCartItemController,
  mobileRemoveCartItemController,
  mobileRemoveCartProductController,
  mobileClearCartController,
  mobileRefreshCartController,
  mobileCreateOrderController,
  mobileListOrdersController,
  mobileGetOrderController,
  mobileListProductsController,
  mobileGetProductBySlugController,
  mobileListCategoriesController,
  mobileGetCategoryBySlugController,
} from "./customer-mobile.controller";
import {
  mobileGetProfileController,
  mobileUpdateProfileController,
  mobileUploadProfileAvatarController,
} from "./customer-mobile.profile.controller";
import {
  mobileCreateCheckoutController,
  mobileListCheckoutsController,
  mobileGetCheckoutController,
  mobileGetCheckoutByTokenController,
  mobileCancelCheckoutController,
} from "./customer-mobile.checkout.controller";

import {
  checkoutIdParamsSchema,
  checkoutQuerySchema,
  checkoutTokenParamsSchema,
  createCheckoutSchema,
} from "../../checkout/checkout.validator";
import {
  mobileInitiatePaymentController,
  mobileListPaymentsController,
  mobileGetPaymentController,
} from "./customer-mobile.payment.controller";

import {
  initiatePaymentSchema,
  paymentQuerySchema,
  paymentTransactionParamsSchema,
  idempotencyHeaderSchema,
} from "../../payments/payment.validator";
import {
  mobileCreateAddressController,
  mobileListAddressesController,
  mobileGetDefaultAddressController,
  mobileGetAddressController,
  mobileUpdateAddressController,
  mobileSetDefaultAddressController,
  mobileDeleteAddressController,
} from "./customer-mobile.address.controller";

import {
  addressIdSchema,
  addressQuerySchema,
  createAddressSchema,
  updateAddressSchema,
} from "../../addresses/address.validator";
import {
  mobileCreateWishlistController,
  mobileGetDefaultWishlistController,
  mobileListWishlistsController,
  mobileGetWishlistController,
  mobileUpdateWishlistController,
  mobileDeleteWishlistController,
  mobileAddWishlistItemController,
  mobileRemoveWishlistItemController,
  mobileRemoveWishlistProductController,
  mobileClearWishlistController,
  mobileArchiveWishlistController,
  mobileSetDefaultWishlistController,
} from "./customer-mobile.wishlist.controller";

import {
  addWishlistItemSchema,
  createWishlistSchema,
  updateWishlistSchema,
  wishlistIdSchema,
  wishlistItemParamsSchema,
  wishlistProductParamsSchema,
  wishlistQuerySchema,
} from "../../wishlist/wishlist.validator";

import {
  mobileCartItemSchema,
  mobileCartItemParamsSchema,
  mobileCartProductParamsSchema,
  mobileCartUpdateSchema,
  mobileOrderCreateSchema,
  mobileOrderParamsSchema,
  mobileOrderQuerySchema,
} from "./customer-mobile.validation";


import {
  mobileCreateCancellationController,
  mobileListCancellationsController,
  mobileGetCancellationController,
} from "./customer-mobile.cancellation.controller";

import {
  cancellationIdParamsSchema,
  cancellationQuerySchema,
  createCancellationSchema,
} from "../../cancellations/cancellation.validator";

const router = Router();


/* Public customer app discovery */
router.get("/products", mobileListProductsController);
router.get("/products/slug/:slug", mobileGetProductBySlugController);
router.get("/categories", mobileListCategoriesController);
router.get("/categories/slug/:slug", mobileGetCategoryBySlugController);

router.get("/reviews/products/:productId", mobileGetProductReviews);
router.get("/ratings/products/:productId/summary", mobileGetRatingSummary);
router.get("/ratings/products/:productId", mobileListProductRatings);
router.get("/support/categories", mobileFaqCategories);
router.get("/support/faqs", mobileListFaqs);
router.get("/support/faqs/:faqId", mobileGetFaq);
router.post("/coupons/validate", mobileValidateCoupon);

router.use(authenticate);


/* Customer profile */
router.get("/profile", mobileGetProfileController);
router.patch("/profile", mobileUpdateProfileController);
router.post("/profile/avatar", uploadSingleImage, mobileUploadProfileAvatarController);

// Checkout
router.post("/checkouts", validate(createCheckoutSchema), mobileCreateCheckoutController);
router.get("/checkouts", validate(checkoutQuerySchema, "query"), mobileListCheckoutsController);
router.get("/checkouts/token/:checkoutToken", validate(checkoutTokenParamsSchema, "params"), mobileGetCheckoutByTokenController);
router.patch("/checkouts/:checkoutId/cancel", validate(checkoutIdParamsSchema, "params"), mobileCancelCheckoutController);
router.get("/checkouts/:checkoutId", validate(checkoutIdParamsSchema, "params"), mobileGetCheckoutController);

// Payments
router.post(
  "/payments/initiate",
  validate(initiatePaymentSchema),
  validate(idempotencyHeaderSchema, "headers"),
  mobileInitiatePaymentController,
);
router.get(
  "/payments",
  validate(paymentQuerySchema, "query"),
  mobileListPaymentsController,
);
router.get(
  "/payments/:transactionId",
  validate(paymentTransactionParamsSchema, "params"),
  mobileGetPaymentController,
);

// Customer Addresses
router.get("/addresses/default", mobileGetDefaultAddressController);
router.get(
  "/addresses",
  validate(addressQuerySchema, "query"),
  mobileListAddressesController,
);
router.post(
  "/addresses",
  validate(createAddressSchema),
  mobileCreateAddressController,
);
router.patch(
  "/addresses/:id/default",
  validate(addressIdSchema, "params"),
  mobileSetDefaultAddressController,
);
router.get(
  "/addresses/:id",
  validate(addressIdSchema, "params"),
  mobileGetAddressController,
);
router.patch(
  "/addresses/:id",
  validate(addressIdSchema, "params"),
  validate(updateAddressSchema),
  mobileUpdateAddressController,
);
router.delete(
  "/addresses/:id",
  validate(addressIdSchema, "params"),
  mobileDeleteAddressController,
);

// Wishlists
router.get("/wishlists/default", mobileGetDefaultWishlistController);
router.get(
  "/wishlists",
  validate(wishlistQuerySchema, "query"),
  mobileListWishlistsController,
);
router.post(
  "/wishlists",
  validate(createWishlistSchema),
  mobileCreateWishlistController,
);
router.delete(
  "/wishlists/:wishlistId/products/:productId/variants/:variantId",
  validate(
    wishlistProductParamsSchema.extend({
      variantId: wishlistIdSchema.shape.wishlistId,
    }),
    "params",
  ),
  mobileRemoveWishlistProductController,
);
router.delete(
  "/wishlists/:wishlistId/products/:productId",
  validate(wishlistProductParamsSchema, "params"),
  mobileRemoveWishlistProductController,
);
router.post(
  "/wishlists/:wishlistId/items",
  validate(wishlistIdSchema, "params"),
  validate(addWishlistItemSchema),
  mobileAddWishlistItemController,
);
router.delete(
  "/wishlists/:wishlistId/items",
  validate(wishlistIdSchema, "params"),
  mobileClearWishlistController,
);
router.delete(
  "/wishlists/:wishlistId/items/:itemId",
  validate(wishlistItemParamsSchema, "params"),
  mobileRemoveWishlistItemController,
);
router.patch(
  "/wishlists/:wishlistId/default",
  validate(wishlistIdSchema, "params"),
  mobileSetDefaultWishlistController,
);
router.patch(
  "/wishlists/:wishlistId/archive",
  validate(wishlistIdSchema, "params"),
  mobileArchiveWishlistController,
);
router.get(
  "/wishlists/:wishlistId",
  validate(wishlistIdSchema, "params"),
  mobileGetWishlistController,
);
router.patch(
  "/wishlists/:wishlistId",
  validate(wishlistIdSchema, "params"),
  validate(updateWishlistSchema),
  mobileUpdateWishlistController,
);
router.delete(
  "/wishlists/:wishlistId",
  validate(wishlistIdSchema, "params"),
  mobileDeleteWishlistController,
);


/* Cart */
router.get("/cart", mobileGetCartController);
router.post("/cart/items", validate(mobileCartItemSchema), mobileAddCartItemController);
router.patch("/cart/items/:itemId", validate(mobileCartItemParamsSchema, "params"), validate(mobileCartUpdateSchema), mobileUpdateCartItemController);
router.delete("/cart/items/:itemId", validate(mobileCartItemParamsSchema, "params"), mobileRemoveCartItemController);
router.delete("/cart/products/:productId/variants/:variantId", validate(mobileCartProductParamsSchema, "params"), mobileRemoveCartProductController);
router.delete("/cart/products/:productId", validate(mobileCartProductParamsSchema, "params"), mobileRemoveCartProductController);
router.delete("/cart/items", mobileClearCartController);
router.post("/cart/refresh-prices", mobileRefreshCartController);

/* Orders */
router.post("/orders", validate(mobileOrderCreateSchema), mobileCreateOrderController);
router.get("/orders", validate(mobileOrderQuerySchema, "query"), mobileListOrdersController);
router.get("/orders/:orderId", validate(mobileOrderParamsSchema, "params"), mobileGetOrderController);


// Customer Cancellation Requests
router.post(
  "/cancellations",
  validate(createCancellationSchema),
  mobileCreateCancellationController,
);
router.get(
  "/cancellations",
  validate(cancellationQuerySchema, "query"),
  mobileListCancellationsController,
);
router.get(
  "/cancellations/:cancellationId",
  validate(cancellationIdParamsSchema, "params"),
  mobileGetCancellationController,
);


router.get(
  "/orders/:orderId/tracking",
  validate(mobileOrderParamsSchema, "params"),
  mobileGetOrderTrackingController,
);


/* Reviews */
router.post("/reviews", mobileCreateReview);
router.get("/reviews/me", mobileGetMyReviews);
router.patch("/reviews/:reviewId", mobileUpdateReview);
router.delete("/reviews/:reviewId", mobileDeleteReview);

/* Ratings */
router.get("/ratings/products/:productId/me", mobileGetMyProductRating);
router.post("/ratings", mobileCreateRating);
router.patch("/ratings/:ratingId", mobileUpdateRating);
router.delete("/ratings/:ratingId", mobileDeleteRating);

/* Returns */
router.post("/returns", mobileCreateReturn);
router.get("/returns", mobileListReturns);
router.get("/returns/:returnId", mobileGetReturn);
router.post("/returns/:returnId/cancel", mobileCancelReturn);

/* Refunds */
router.get("/refunds", mobileListRefunds);
router.get("/refunds/:refundId", mobileGetRefund);

/* Customer Support */
router.post("/support/tickets", mobileCreateTicket);
router.get("/support/tickets", mobileListTickets);
router.get("/support/tickets/:ticketId", mobileGetTicket);
router.post("/support/tickets/:ticketId/replies", mobileReplyTicket);
router.post("/support/tickets/:ticketId/close", mobileCloseTicket);

/* Coupon validation */


/* Loyalty and reward points */
router.get("/loyalty/program", mobileGetLoyaltyProgram);
router.get("/loyalty/me", mobileGetLoyaltyMembership);
router.get("/reward-points/balance", mobileGetRewardBalance);
router.get("/reward-points/history", mobileGetRewardHistory);


export default router;
