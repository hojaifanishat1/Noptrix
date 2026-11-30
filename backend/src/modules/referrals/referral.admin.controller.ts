import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  getAdminReferralSummary,
  listAdminReferrals,
  updateAdminReferralStatus,
  listAdminReferralCodes,
  updateAdminReferralCodeStatus,
} from "./referral.admin.service";

const allowedStatuses = [
  "PENDING",
  "QUALIFIED",
  "REWARDED",
  "REJECTED",
] as const;

export const getAdminReferralSummaryController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getAdminReferralSummary();
    res.status(200).json(
      ApiResponse.ok(data, "Referral summary retrieved.").serialize(),
    );
  },
);

export const listAdminReferralsController = asyncHandler(
  async (req: Request, res: Response) => {
    const rawStatus =
      typeof req.query.status === "string" ? req.query.status : undefined;

    const status = allowedStatuses.includes(rawStatus as typeof allowedStatuses[number])
      ? (rawStatus as typeof allowedStatuses[number])
      : undefined;

    const result = await listAdminReferrals({
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
      status,
    });

    res.status(200).json({
      success: true,
      message: "Referrals retrieved.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const updateAdminReferralStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    const status = req.body.status;

    if (status !== "QUALIFIED" && status !== "REJECTED") {
      res.status(400).json({
        success: false,
        message: "Status must be QUALIFIED or REJECTED.",
      });
      return;
    }

    const data = await updateAdminReferralStatus(
      String(req.params.referralId),
      status,
    );

    res.status(200).json(
      ApiResponse.ok(data, "Referral status updated.").serialize(),
    );
  },
);

export const listAdminReferralCodesController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listAdminReferralCodes({
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Referral codes retrieved.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const updateAdminReferralCodeStatusController = asyncHandler(
  async (req: Request, res: Response) => {
    if (typeof req.body.isActive !== "boolean") {
      res.status(400).json({
        success: false,
        message: "isActive must be a boolean.",
      });
      return;
    }

    const data = await updateAdminReferralCodeStatus(
      String(req.params.codeId),
      req.body.isActive,
    );

    res.status(200).json(
      ApiResponse.ok(data, "Referral code status updated.").serialize(),
    );
  },
);
