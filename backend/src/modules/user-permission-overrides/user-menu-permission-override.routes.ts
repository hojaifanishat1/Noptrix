import { Router } from "express";

import {
  ownerAuth,
  ownerSecretVerified,
} from "../../middlewares/ownerAuth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import {
  getUserMenuPermissionsController,
  replaceUserMenuPermissionsController,
} from "./user-menu-permission-override.controller";
import {
  replaceUserMenuPermissionsSchema,
  userMenuPermissionParamsSchema,
} from "./user-menu-permission-override.validator";

const router = Router();
const ownerOnly = [ownerAuth, ownerSecretVerified];

router.get(
  "/:userType/:targetId",
  ...ownerOnly,
  validate(userMenuPermissionParamsSchema, "params"),
  getUserMenuPermissionsController,
);

router.put(
  "/:userType/:targetId",
  ...ownerOnly,
  validate(userMenuPermissionParamsSchema, "params"),
  validate(replaceUserMenuPermissionsSchema, "body"),
  replaceUserMenuPermissionsController,
);

export default router;
