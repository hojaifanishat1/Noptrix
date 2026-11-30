import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiResponse } from "../../utils/ApiResponse";
import {
  adjustCustomerRewardPoints,
  getAdminRewardPointHistory,
  getAdminRewardPointSummary,
  listAdminRewardPointAccounts,
} from "./reward-point.admin.service";

function getActorId(req: Request): string {
  return String(
    req.ownerAuth?.ownerId ??
      req.ownerAuth?.userId ??
      req.adminAuth?.adminId ??
      "SYSTEM",
  );
}

export const getAdminRewardPointSummaryController = asyncHandler(
  async (_req: Request, res: Response) => {
    const data = await getAdminRewardPointSummary();
    res.status(200).json(
      ApiResponse.ok(data, "Reward points summary retrieved.").serialize(),
    );
  },
);

export const listAdminRewardPointAccountsController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await listAdminRewardPointAccounts({
      page: Number(req.query.page ?? 1),
      limit: Number(req.query.limit ?? 20),
      search: typeof req.query.search === "string" ? req.query.search : undefined,
    });

    res.status(200).json({
      success: true,
      message: "Reward point accounts retrieved.",
      data: result.items,
      pagination: result.pagination,
    });
  },
);

export const getAdminRewardPointHistoryController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await getAdminRewardPointHistory(
      String(req.params.userId),
      {
        page: Number(req.query.page ?? 1),
        limit: Number(req.query.limit ?? 20),
      },
    );

    res.status(200).json({
      success: true,
      message: "Customer reward history retrieved.",
      data: result,
      pagination: result.pagination,
    });
  },
);

export const adjustCustomerRewardPointsController = asyncHandler(
  async (req: Request, res: Response) => {
    const points = Number(req.body.points);
    const reason =
      typeof req.body.reason === "string" ? req.body.reason : "";

    const result = await adjustCustomerRewardPoints({
      userId: String(req.params.userId),
      points,
      reason,
      actorId: getActorId(req),
    });

    res.status(200).json(
      ApiResponse.ok(result, "Customer reward points adjusted.").serialize(),
    );
  },
);
