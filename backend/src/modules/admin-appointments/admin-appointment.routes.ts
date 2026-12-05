import { Router } from "express";

import {
  ownerAuth,
  ownerSecretVerified,
} from "../../middlewares/ownerAuth.middleware";
import { userAuth } from "../../middlewares/userAuth.middleware";
import { validate } from "../../middlewares/validation.middleware";
import {
  acceptAdminAppointmentInvitationController,
  activateAdminAppointmentController,
  createAdminAppointmentController,
  getAdminAppointmentByApplicationController,
  getAdminAppointmentInvitationController,
  revokeAdminAppointmentController,
} from "./admin-appointment.controller";
import {
  adminAppointmentApplicationParamSchema,
  adminAppointmentIdParamSchema,
  adminAppointmentTokenParamSchema,
  createAdminAppointmentSchema,
} from "./admin-appointment.validator";

const router = Router();
const ownerOnly = [ownerAuth, ownerSecretVerified];

router.post(
  "/",
  ...ownerOnly,
  validate(createAdminAppointmentSchema, "body"),
  createAdminAppointmentController,
);

router.get(
  "/application/:applicationId",
  ...ownerOnly,
  validate(adminAppointmentApplicationParamSchema, "params"),
  getAdminAppointmentByApplicationController,
);

router.post(
  "/:appointmentId/activate",
  ...ownerOnly,
  validate(adminAppointmentIdParamSchema, "params"),
  activateAdminAppointmentController,
);

router.post(
  "/:appointmentId/revoke",
  ...ownerOnly,
  validate(adminAppointmentIdParamSchema, "params"),
  revokeAdminAppointmentController,
);

router.get(
  "/invitation/:token",
  userAuth,
  validate(adminAppointmentTokenParamSchema, "params"),
  getAdminAppointmentInvitationController,
);

router.post(
  "/invitation/:token/accept",
  userAuth,
  validate(adminAppointmentTokenParamSchema, "params"),
  acceptAdminAppointmentInvitationController,
);

export default router;
