import { Request, Response } from "express";

import { getAuthenticatedOwnerId } from "../../middlewares/ownerAuth.middleware";
import { getAuthenticatedUserId } from "../../middlewares/userAuth.middleware";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  acceptAdminAppointmentInvitation,
  activateAdminAppointment,
  createAdminAppointment,
  getAdminAppointmentByApplication,
  getAdminAppointmentInvitation,
  revokeAdminAppointment,
} from "./admin-appointment.service";

const getRouteParam = (
  value: string | string[] | undefined,
  fieldName: string,
): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`${fieldName} is required.`);
  }
  return value.trim();
};

export const createAdminAppointmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const appointment = await createAdminAppointment(
      getAuthenticatedOwnerId(req),
      req.body.applicationId,
    );
    res.status(201).json({
      success: true,
      message: "Owner appointment invitation sent.",
      data: appointment,
    });
  },
);

export const getAdminAppointmentByApplicationController = asyncHandler(
  async (req: Request, res: Response) => {
    const appointment = await getAdminAppointmentByApplication(
      getRouteParam(req.params.applicationId, "Application ID"),
    );
    res.status(200).json({
      success: true,
      message: "Appointment status retrieved.",
      data: appointment,
    });
  },
);

export const activateAdminAppointmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const appointment = await activateAdminAppointment(
      getAuthenticatedOwnerId(req),
      getRouteParam(req.params.appointmentId, "Appointment ID"),
    );
    res.status(200).json({
      success: true,
      message: "Administrator account activated by Owner.",
      data: appointment,
    });
  },
);

export const revokeAdminAppointmentController = asyncHandler(
  async (req: Request, res: Response) => {
    const appointment = await revokeAdminAppointment(
      getAuthenticatedOwnerId(req),
      getRouteParam(req.params.appointmentId, "Appointment ID"),
    );
    res.status(200).json({
      success: true,
      message: "Appointment invitation revoked.",
      data: appointment,
    });
  },
);

export const getAdminAppointmentInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await getAdminAppointmentInvitation(
      getRouteParam(req.params.token, "Invitation token"),
      getAuthenticatedUserId(req),
    );
    res.status(200).json({
      success: true,
      message: "Appointment invitation retrieved.",
      data: result,
    });
  },
);

export const acceptAdminAppointmentInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await acceptAdminAppointmentInvitation(
      getRouteParam(req.params.token, "Invitation token"),
      getAuthenticatedUserId(req),
    );
    res.status(200).json({
      success: true,
      message: "Appointment accepted. The Owner must still activate the account.",
      data: result,
    });
  },
);
