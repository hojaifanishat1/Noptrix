import { Router } from "express";
import { ownerOrAdminAuth } from "../../middlewares/ownerOrAdminAuth.middleware";
import {
  loadAuthenticatedPermissions,
  requirePermission,
} from "../../middlewares/permission.middleware";
import {
  listSellerOrdersAdminController,
  listSellerReviewsAdminController,
  getSellerPerformanceAdminController,
} from "./seller-management.admin.controller";

const router = Router();

router.use(ownerOrAdminAuth);
router.use(loadAuthenticatedPermissions);

router.get(
  "/orders",
  requirePermission("seller_orders.read"),
  listSellerOrdersAdminController,
);

router.get(
  "/reviews",
  requirePermission("seller_reviews.read"),
  listSellerReviewsAdminController,
);

router.get(
  "/performance/:sellerId",
  requirePermission("sellers.read"),
  getSellerPerformanceAdminController,
);

export default router;
