import type { Request, Response } from "express";

import { asyncHandler } from "../../../utils/asyncHandler";

import {
  checkMobileAppVersion,
} from "./mobile-app-version.service";

import type {
  MobileAppVersionQuery,
} from "./mobile-app-version.validation";

export const checkMobileAppVersionController = asyncHandler(
  async (req: Request, res: Response) => {
    const query = req.query as unknown as MobileAppVersionQuery;

    const result = await checkMobileAppVersion(query);

    res.setHeader(
      "Cache-Control",
      "public, max-age=60, stale-while-revalidate=300",
    );

    res.status(200).json({
      success: true,
      message: "Mobile app version checked successfully.",
      data: result,
    });
  },
);
