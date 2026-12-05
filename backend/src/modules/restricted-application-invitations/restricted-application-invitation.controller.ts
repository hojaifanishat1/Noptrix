import { Request, Response } from "express";

import { getAuthenticatedOwnerId } from "../../middlewares/ownerAuth.middleware";
import { getAuthenticatedUserId } from "../../middlewares/userAuth.middleware";
import { ApiError } from "../../utils/ApiError";
import { asyncHandler } from "../../utils/asyncHandler";
import {
  createRestrictedApplicationInvitation,
  getRestrictedApplicationInvitation,
  listRestrictedApplicationInvitations,
  revokeRestrictedApplicationInvitation,
  submitRestrictedApplication,
} from "./restricted-application-invitation.service";

const getRouteParam = (
  value: string | string[] | undefined,
  fieldName: string,
): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw ApiError.badRequest(`${fieldName} is required.`);
  }
  return value.trim();
};

export const createRestrictedApplicationInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const invitation = await createRestrictedApplicationInvitation(
      getAuthenticatedOwnerId(req),
      req.body,
    );
    res.status(201).json({
      success: true,
      message: "Private application invitation sent.",
      data: invitation,
    });
  },
);

export const listRestrictedApplicationInvitationsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listRestrictedApplicationInvitations(
      req.query as never,
    );
    res.status(200).json({
      success: true,
      message: "Private application invitations retrieved.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const revokeRestrictedApplicationInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const invitation = await revokeRestrictedApplicationInvitation(
      getAuthenticatedOwnerId(req),
      getRouteParam(req.params.invitationId, "Invitation ID"),
    );
    res.status(200).json({
      success: true,
      message: "Private application invitation revoked.",
      data: invitation,
    });
  },
);

export const getRestrictedApplicationInvitationController = asyncHandler(
  async (req: Request, res: Response) => {
    const invitation = await getRestrictedApplicationInvitation(
      getRouteParam(req.params.token, "Invitation token"),
      getAuthenticatedUserId(req),
    );
    res.status(200).json({
      success: true,
      message: "Private vacancy invitation retrieved.",
      data: invitation,
    });
  },
);

export const submitRestrictedApplicationController = asyncHandler(
  async (req: Request, res: Response) => {
    const application = await submitRestrictedApplication(
      getRouteParam(req.params.token, "Invitation token"),
      getAuthenticatedUserId(req),
      req.body,
    );
    res.status(201).json({
      success: true,
      message: "Application submitted successfully.",
      data: application,
    });
  },
);
