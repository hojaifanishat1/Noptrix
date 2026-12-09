import { Router } from "express";

import { authenticate } from "../../../middlewares/auth.middleware";
import { sellerAuth } from "../../../middlewares/sellerAuth.middleware";
import { riderAuth } from "../../../middlewares/riderAuth.middleware";
import { createRateLimiter } from "../../../middlewares/rateLimit.middleware";
import { validate } from "../../../middlewares/validation.middleware";

import {
  mobileNotificationIdParamsSchema,
  mobileNotificationListQuerySchema,
} from "./mobile-notification.validation";

import {
  listMobileNotificationsController,
  getMobileNotificationController,
  markMobileNotificationReadController,
  markMobileNotificationUnreadController,
  markAllMobileNotificationsReadController,
  deleteMobileNotificationController,
} from "./mobile-notification.controller";

const createMobileNotificationLimiter = (key: string) =>
  createRateLimiter(
    {
      windowMs: 15 * 60 * 1000,
      limit: 120,
    },
    `mobile-notification-${key}`,
  );

const registerNotificationRoutes = (router: Router) => {
  router.get(
    "/",
    validate(mobileNotificationListQuerySchema, "query"),
    listMobileNotificationsController,
  );

  router.post(
    "/read-all",
    markAllMobileNotificationsReadController,
  );

  router.get(
    "/:notificationId",
    validate(mobileNotificationIdParamsSchema, "params"),
    getMobileNotificationController,
  );

  router.patch(
    "/:notificationId/read",
    validate(mobileNotificationIdParamsSchema, "params"),
    markMobileNotificationReadController,
  );

  router.patch(
    "/:notificationId/unread",
    validate(mobileNotificationIdParamsSchema, "params"),
    markMobileNotificationUnreadController,
  );

  router.delete(
    "/:notificationId",
    validate(mobileNotificationIdParamsSchema, "params"),
    deleteMobileNotificationController,
  );
};

export const customerMobileNotificationRoutes = Router();
customerMobileNotificationRoutes.use(authenticate);
customerMobileNotificationRoutes.use(
  createMobileNotificationLimiter("customer"),
);
registerNotificationRoutes(customerMobileNotificationRoutes);

export const sellerMobileNotificationRoutes = Router();
sellerMobileNotificationRoutes.use(sellerAuth);
sellerMobileNotificationRoutes.use(
  createMobileNotificationLimiter("seller"),
);
registerNotificationRoutes(sellerMobileNotificationRoutes);

export const riderMobileNotificationRoutes = Router();
riderMobileNotificationRoutes.use(riderAuth);
riderMobileNotificationRoutes.use(
  createMobileNotificationLimiter("rider"),
);
registerNotificationRoutes(riderMobileNotificationRoutes);
