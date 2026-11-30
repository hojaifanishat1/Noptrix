import { Types } from "mongoose";
import { User } from "../users/user.model";
import { ApiError } from "../../utils/ApiError";
import { ReferralCodeModel, ReferralModel } from "./referral.model";
import type { ReferralStatus } from "./referral.types";

const STATUSES: ReferralStatus[] = [
  "PENDING",
  "QUALIFIED",
  "REWARDED",
  "REJECTED",
];

export async function getAdminReferralSummary() {
  const [referralCounts, codeCounts] = await Promise.all([
    ReferralModel.aggregate([
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        },
      },
    ]),
    ReferralCodeModel.aggregate([
      {
        $group: {
          _id: "$isActive",
          count: { $sum: 1 },
        },
      },
    ]),
  ]);

  const summary = {
    total: 0,
    pending: 0,
    qualified: 0,
    rewarded: 0,
    rejected: 0,
    activeCodes: 0,
    inactiveCodes: 0,
  };

  for (const item of referralCounts) {
    const count = Number(item.count || 0);
    summary.total += count;

    if (item._id === "PENDING") summary.pending = count;
    if (item._id === "QUALIFIED") summary.qualified = count;
    if (item._id === "REWARDED") summary.rewarded = count;
    if (item._id === "REJECTED") summary.rejected = count;
  }

  for (const item of codeCounts) {
    if (item._id === true) summary.activeCodes = Number(item.count || 0);
    if (item._id === false) summary.inactiveCodes = Number(item.count || 0);
  }

  return summary;
}

export async function listAdminReferrals(input: {
  page: number;
  limit: number;
  search?: string;
  status?: ReferralStatus;
}) {
  const page = Math.max(1, input.page || 1);
  const limit = Math.min(100, Math.max(1, input.limit || 20));
  const filter: Record<string, unknown> = {};

  if (input.status && STATUSES.includes(input.status)) {
    filter.status = input.status;
  }

  if (input.search?.trim()) {
    const search = input.search.trim();
    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const users = await User.find({
      $or: [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
        { phone: { $regex: escaped, $options: "i" } },
      ],
    })
      .select("_id")
      .limit(500)
      .lean();

    const userIds = users.map((user) => user._id);

    filter.$or = [
      { referralCode: { $regex: escaped, $options: "i" } },
      { referrerId: { $in: userIds } },
      { referredUserId: { $in: userIds } },
    ];
  }

  const [items, total] = await Promise.all([
    ReferralModel.find(filter)
      .populate({
        path: "referrerId",
        select: "name email phone status",
      })
      .populate({
        path: "referredUserId",
        select: "name email phone status",
      })
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ReferralModel.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
      hasNextPage: page * limit < total,
      hasPreviousPage: page > 1,
    },
  };
}

export async function updateAdminReferralStatus(
  referralId: string,
  status: "QUALIFIED" | "REJECTED",
) {
  if (!Types.ObjectId.isValid(referralId)) {
    throw ApiError.badRequest("Invalid referral ID.");
  }

  if (!["QUALIFIED", "REJECTED"].includes(status)) {
    throw ApiError.badRequest("Invalid referral status.");
  }

  const referral = await ReferralModel.findById(referralId);

  if (!referral) {
    throw ApiError.notFound("Referral not found.");
  }

  if (referral.status !== "PENDING") {
    throw ApiError.conflict(
      "Only pending referrals can be qualified or rejected.",
    );
  }

  referral.status = status;

  if (status === "QUALIFIED") {
    referral.qualifiedAt = new Date();
  }

  await referral.save();

  return referral;
}

export async function listAdminReferralCodes(input: {
  page: number;
  limit: number;
  search?: string;
}) {
  const page = Math.max(1, input.page || 1);
  const limit = Math.min(100, Math.max(1, input.limit || 20));
  const filter: Record<string, unknown> = {};

  if (input.search?.trim()) {
    const escaped = input.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const users = await User.find({
      $or: [
        { name: { $regex: escaped, $options: "i" } },
        { email: { $regex: escaped, $options: "i" } },
      ],
    }).select("_id").limit(500).lean();

    filter.$or = [
      { code: { $regex: escaped, $options: "i" } },
      { referrerId: { $in: users.map((user) => user._id) } },
    ];
  }

  const [items, total] = await Promise.all([
    ReferralCodeModel.find(filter)
      .populate("referrerId", "name email phone status")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    ReferralCodeModel.countDocuments(filter),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function updateAdminReferralCodeStatus(
  codeId: string,
  isActive: boolean,
) {
  if (!Types.ObjectId.isValid(codeId)) {
    throw ApiError.badRequest("Invalid referral code ID.");
  }

  const code = await ReferralCodeModel.findByIdAndUpdate(
    codeId,
    { $set: { isActive } },
    { new: true, runValidators: true },
  );

  if (!code) {
    throw ApiError.notFound("Referral code not found.");
  }

  return code;
}
