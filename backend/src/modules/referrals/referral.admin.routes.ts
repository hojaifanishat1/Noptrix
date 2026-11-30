import { Router } from "express";
import { ownerOrAdminAuth } from "../../middlewares/ownerOrAdminAuth.middleware";
import {
  getAdminReferralSummaryController,
  listAdminReferralsController,
  updateAdminReferralStatusController,
  listAdminReferralCodesController,
  updateAdminReferralCodeStatusController,
} from "./referral.admin.controller";

const router = Router();

router.use(ownerOrAdminAuth);

router.get("/summary", getAdminReferralSummaryController);
router.get("/referrals", listAdminReferralsController);
router.patch(
  "/referrals/:referralId/status",
  updateAdminReferralStatusController,
);

router.get("/codes", listAdminReferralCodesController);
router.patch(
  "/codes/:codeId/status",
  updateAdminReferralCodeStatusController,
);

export default router;
