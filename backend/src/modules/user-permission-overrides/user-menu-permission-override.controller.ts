import { Request, Response } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import { getAuthenticatedOwnerId } from "../../middlewares/ownerAuth.middleware";
import {
  getUserMenuPermissions,
  replaceUserMenuPermissions,
} from "./user-menu-permission-override.service";
import type {
  ManagedUserType,
  ReplaceUserMenuPermissionsInput,
} from "./user-menu-permission-override.validator";

const getRouteParams = (
  req: Request,
): { readonly userType: ManagedUserType; readonly targetId: string } => {
  const { userType, targetId } = req.params;

  if (
    (userType !== "ADMIN" && userType !== "EMPLOYEE") ||
    typeof targetId !== "string"
  ) {
    throw new Error("Validated user permission route parameters are missing.");
  }

  return { userType, targetId };
};

export const getUserMenuPermissionsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { userType, targetId } = getRouteParams(req);
    const snapshot = await getUserMenuPermissions(userType, targetId);

    res.status(200).json({
      success: true,
      data: snapshot,
    });
  },
);

export const replaceUserMenuPermissionsController = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const { userType, targetId } = getRouteParams(req);
    const snapshot = await replaceUserMenuPermissions(
      userType,
      targetId,
      req.body as ReplaceUserMenuPermissionsInput,
      getAuthenticatedOwnerId(req),
      {
        method: req.method,
        path: req.originalUrl,
        ipAddress: req.ip,
        userAgent: req.get("user-agent"),
      },
    );

    res.status(200).json({
      success: true,
      message: "User menu permissions saved successfully.",
      data: snapshot,
    });
  },
);
