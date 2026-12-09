import { Router } from "express";

import { authenticate } from "../../../middlewares/auth.middleware";
import { sellerAuth } from "../../../middlewares/sellerAuth.middleware";
import { riderAuth } from "../../../middlewares/riderAuth.middleware";

import { createRateLimiter } from "../../../middlewares/rateLimit.middleware";
import { validate } from "../../../middlewares/validation.middleware";

import {
  registerMobileDeviceSchema,
  mobileDeviceIdParamsSchema,
} from "./mobile-device.validation";

import {
  customerMobileDeviceController,
  sellerMobileDeviceController,
  riderMobileDeviceController,
} from "./mobile-device.controller";

/**
 * Separate rate limiters prevent one actor group from
 * consuming another actor group's device-management quota.
 */
const customerDeviceLimiter = createRateLimiter(
  {
    windowMs: 15 * 60 * 1000,
    limit: 60,
  },
  "mobile-device-customer",
);

const sellerDeviceLimiter = createRateLimiter(
  {
    windowMs: 15 * 60 * 1000,
    limit: 60,
  },
  "mobile-device-seller",
);

const riderDeviceLimiter = createRateLimiter(
  {
    windowMs: 15 * 60 * 1000,
    limit: 60,
  },
  "mobile-device-rider",
);

/**
 * Customer mobile device routes.
 *
 * Mount prefix: /mobile/customer/devices
 */
export const customerMobileDeviceRoutes = Router();

customerMobileDeviceRoutes.use(authenticate);
customerMobileDeviceRoutes.use(customerDeviceLimiter);

customerMobileDeviceRoutes.post(
  "/register",
  validate(registerMobileDeviceSchema),
  customerMobileDeviceController.register,
);

customerMobileDeviceRoutes.get(
  "/",
  customerMobileDeviceController.list,
);

customerMobileDeviceRoutes.delete(
  "/:deviceId",
  validate(mobileDeviceIdParamsSchema, "params"),
  customerMobileDeviceController.deactivate,
);

customerMobileDeviceRoutes.post(
  "/logout-all",
  customerMobileDeviceController.deactivateAll,
);

/**
 * Seller mobile device routes.
 *
 * Mount prefix: /mobile/seller/devices
 */
export const sellerMobileDeviceRoutes = Router();

sellerMobileDeviceRoutes.use(sellerAuth);
sellerMobileDeviceRoutes.use(sellerDeviceLimiter);

sellerMobileDeviceRoutes.post(
  "/register",
  validate(registerMobileDeviceSchema),
  sellerMobileDeviceController.register,
);

sellerMobileDeviceRoutes.get(
  "/",
  sellerMobileDeviceController.list,
);

sellerMobileDeviceRoutes.delete(
  "/:deviceId",
  validate(mobileDeviceIdParamsSchema, "params"),
  sellerMobileDeviceController.deactivate,
);

sellerMobileDeviceRoutes.post(
  "/logout-all",
  sellerMobileDeviceController.deactivateAll,
);

/**
 * Rider mobile device routes.
 *
 * Mount prefix: /mobile/rider/devices
 */
export const riderMobileDeviceRoutes = Router();

riderMobileDeviceRoutes.use(riderAuth);
riderMobileDeviceRoutes.use(riderDeviceLimiter);

riderMobileDeviceRoutes.post(
  "/register",
  validate(registerMobileDeviceSchema),
  riderMobileDeviceController.register,
);

riderMobileDeviceRoutes.get(
  "/",
  riderMobileDeviceController.list,
);

riderMobileDeviceRoutes.delete(
  "/:deviceId",
  validate(mobileDeviceIdParamsSchema, "params"),
  riderMobileDeviceController.deactivate,
);

riderMobileDeviceRoutes.post(
  "/logout-all",
  riderMobileDeviceController.deactivateAll,
);
