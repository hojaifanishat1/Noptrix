import { Router } from "express";
import {
  ownerOrAdminAuth,
} from "../../middlewares/ownerOrAdminAuth.middleware";
import {
  adjustCustomerRewardPointsController,
  getAdminRewardPointHistoryController,
  getAdminRewardPointSummaryController,
  listAdminRewardPointAccountsController,
} from "./reward-point.admin.controller";

const router = Router();

router.use(ownerOrAdminAuth);

router.get("/summary", getAdminRewardPointSummaryController);
router.get("/accounts", listAdminRewardPointAccountsController);
router.get("/accounts/:userId/history", getAdminRewardPointHistoryController);
router.post("/accounts/:userId/adjust", adjustCustomerRewardPointsController);

export default router;
