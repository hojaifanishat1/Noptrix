import { Router } from "express";

import { createRateLimiter } from "../../../middlewares/rateLimit.middleware";
import { validate } from "../../../middlewares/validation.middleware";

import { mobileAppConfigParamsSchema } from "./mobile-app-config.validation";

import {
  getPublicMobileAppConfigController,
} from "./mobile-app-config.controller";

const router = Router();

const publicMobileConfigLimiter = createRateLimiter(
  {
    windowMs: 15 * 60 * 1000,
    limit: 120,
  },
  "mobile-public-app-config",
);

router.use(publicMobileConfigLimiter);

router.get(
  "/:appType",
  validate(mobileAppConfigParamsSchema, "params"),
  getPublicMobileAppConfigController,
);

export default router;
