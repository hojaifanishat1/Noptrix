import { Router } from "express";

import {
  ownerAuth,
  ownerSecretVerified,
} from "../../middlewares/ownerAuth.middleware";
import { userAuth } from "../../middlewares/userAuth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import {
  createRestrictedApplicationInvitationController,
  getRestrictedApplicationInvitationController,
  listRestrictedApplicationInvitationsController,
  revokeRestrictedApplicationInvitationController,
  submitRestrictedApplicationController,
} from "./restricted-application-invitation.controller";
import {
  createRestrictedApplicationInvitationSchema,
  restrictedApplicationInvitationIdSchema,
  restrictedApplicationInvitationQuerySchema,
  restrictedApplicationInvitationTokenSchema,
  submitRestrictedApplicationSchema,
} from "./restricted-application-invitation.validator";

const router = Router();
const ownerOnly = [ownerAuth, ownerSecretVerified];

router.post(
  "/",
  ...ownerOnly,
  validate(createRestrictedApplicationInvitationSchema, "body"),
  createRestrictedApplicationInvitationController,
);

router.get(
  "/",
  ...ownerOnly,
  validate(restrictedApplicationInvitationQuerySchema, "query"),
  listRestrictedApplicationInvitationsController,
);

router.post(
  "/:invitationId/revoke",
  ...ownerOnly,
  validate(restrictedApplicationInvitationIdSchema, "params"),
  revokeRestrictedApplicationInvitationController,
);

router.get(
  "/:token",
  userAuth,
  validate(restrictedApplicationInvitationTokenSchema, "params"),
  getRestrictedApplicationInvitationController,
);

router.post(
  "/:token/application",
  userAuth,
  validate(restrictedApplicationInvitationTokenSchema, "params"),
  validate(submitRestrictedApplicationSchema, "body"),
  submitRestrictedApplicationController,
);

export default router;
