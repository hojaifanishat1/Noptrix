import { Router } from "express";

import { createRateLimiter } from "../../../middlewares/rateLimit.middleware";
import { validate } from "../../../middlewares/validation.middleware";

import {
  mobileAppVersionQuerySchema,
} from "./mobile-app-version.validation";

import {
  checkMobileAppVersionController,
} from "./mobile-app-version.controller";

const router = Router();

const mobileVersionCheckLimiter = createRateLimiter(
  {
    windowMs: 15 * 60 * 1000,
    limit: 120,
  },
  "mobile-app-version-check",
);

router.use(mobileVersionCheckLimiter);

router.get(
  "/check",
  validate(mobileAppVersionQuerySchema, "query"),
  checkMobileAppVersionController,
);

export default router;
