import { Router } from "express";
import { adminAuth } from "../../middlewares/adminAuth.middleware";
import { requirePermissionMatch } from "../../middlewares/permission.middleware";
import { validateRequest } from "../../middlewares/validation.middleware";

import {
  createFamilyController,
  listFamiliesController,
  getFamilyController,
  updateFamilyController,
  addFamilyProductsController,
  removeFamilyProductController,
  deleteFamilyController,
} from "./product-family.controller";

import {
  createFamilySchema,
  familyIdSchema,
  addFamilyProductsSchema,
  removeFamilyProductSchema,
  updateFamilySchema,
} from "./product-family.validator";

const router = Router();

router.use(adminAuth);

router.get(
  "/",
  requirePermissionMatch("products.read"),
  listFamiliesController,
);

router.post(
  "/",
  requirePermissionMatch("products.create"),
  validateRequest({ body: createFamilySchema.shape.body }),
  createFamilyController,
);

router.get(
  "/:id",
  requirePermissionMatch("products.read"),
  validateRequest({ params: familyIdSchema.shape.params }),
  getFamilyController,
);

router.patch(
  "/:id",
  requirePermissionMatch("products.update"),
  validateRequest({
    params: updateFamilySchema.shape.params,
    body: updateFamilySchema.shape.body,
  }),
  updateFamilyController,
);

router.post(
  "/:id/products",
  requirePermissionMatch("products.update"),
  validateRequest({
    params: addFamilyProductsSchema.shape.params,
    body: addFamilyProductsSchema.shape.body,
  }),
  addFamilyProductsController,
);

router.delete(
  "/:id/products/:productId",
  requirePermissionMatch("products.update"),
  validateRequest({ params: removeFamilyProductSchema.shape.params }),
  removeFamilyProductController,
);

router.delete(
  "/:id",
  requirePermissionMatch("products.delete"),
  validateRequest({ params: familyIdSchema.shape.params }),
  deleteFamilyController,
);

export default router;
