import { Router } from "express";

import { adminAuth } from "../../middlewares/adminAuth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  getNotificationController,
  getBrowserPushConfigurationController,
  getNotificationSummaryController,
  getNotificationPreferencesController,
  listNotificationsController,
  markAllNotificationsReadController,
  markNotificationReadController,
  registerBrowserPushSubscriptionController,
  removeBrowserPushSubscriptionController,
  updateNotificationPreferencesController,
} from "./notification.controller";
import {
  notificationIdParamSchema,
  notificationListQuerySchema,
  notificationPreferencesSchema,
  pushSubscriptionSchema,
  removePushSubscriptionSchema,
} from "./notification.validator";

const router = Router();

router.use(adminAuth);

router.get("/summary", asyncHandler(getNotificationSummaryController));
router.get("/preferences", asyncHandler(getNotificationPreferencesController));
router.patch(
  "/preferences",
  validate(notificationPreferencesSchema, "body"),
  asyncHandler(updateNotificationPreferencesController),
);
router.get("/push/config", asyncHandler(getBrowserPushConfigurationController));
router.post(
  "/push/subscription",
  validate(pushSubscriptionSchema, "body"),
  asyncHandler(registerBrowserPushSubscriptionController),
);
router.delete(
  "/push/subscription",
  validate(removePushSubscriptionSchema, "body"),
  asyncHandler(removeBrowserPushSubscriptionController),
);
router.get(
  "/",
  validate(notificationListQuerySchema, "query"),
  asyncHandler(listNotificationsController),
);
router.patch("/read-all", asyncHandler(markAllNotificationsReadController));
router.get(
  "/:notificationId",
  validate(notificationIdParamSchema, "params"),
  asyncHandler(getNotificationController),
);
router.patch(
  "/:notificationId/read",
  validate(notificationIdParamSchema, "params"),
  asyncHandler(markNotificationReadController),
);

export default router;
