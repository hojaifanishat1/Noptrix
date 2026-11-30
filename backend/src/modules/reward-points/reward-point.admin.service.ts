import mongoose, { Types } from "mongoose";
import { User } from "../users/user.model";
import {
  RewardPointAccountModel,
  RewardPointTransactionModel,
} from "./reward-point.model";
import { REWARD_POINT_TRANSACTION_TYPES } from "./reward-point.types";
import { ApiError } from "../../utils/ApiError";

export async function getAdminRewardPointSummary() {
  const [accounts, transactions] = await Promise.all([
    RewardPointAccountModel.aggregate([
      {
        $group: {
          _id: null,
          accounts: { $sum: 1 },
          balance: { $sum: "$balance" },
          lifetimeEarned: { $sum: "$lifetimeEarned" },
          lifetimeRedeemed: { $sum: "$lifetimeRedeemed" },
        },
      },
    ]),
    RewardPointTransactionModel.aggregate([
      {
        $group: {
          _id: "$type",
          count: { $sum: 1 },
          points: { $sum: "$points" },
        },
      },
    ]),
  ]);

  const account = accounts[0] ?? {
    accounts: 0,
    balance: 0,
    lifetimeEarned: 0,
    lifetimeRedeemed: 0,
  };

  return {
    totalAccounts: account.accounts,
    outstandingPoints: account.balance,
    lifetimeEarned: account.lifetimeEarned,
    lifetimeRedeemed: account.lifetimeRedeemed,
    transactions: transactions.reduce(
      (result, item) => {
        result[item._id] = {
          count: item.count,
          points: item.points,
        };
        return result;
      },
      {} as Record<string, { count: number; points: number }>,
    ),
  };
}

export async function listAdminRewardPointAccounts(input: {
  page: number;
  limit: number;
  search?: string;
}) {
  const page = Math.max(1, input.page);
  const limit = Math.min(100, Math.max(1, input.limit));
  const skip = (page - 1) * limit;

  let userIds: Types.ObjectId[] | undefined;

  if (input.search?.trim()) {
    const search = input.search.trim();
    const users = await User.find({
      $or: [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
        { phone: { $regex: search, $options: "i" } },
      ],
    })
      .select("_id")
      .limit(500)
      .lean();

    userIds = users.map((user) => user._id);

    if (!userIds.length) {
      return {
        items: [],
        pagination: { page, limit, total: 0, totalPages: 0 },
      };
    }
  }

  const filter = userIds ? { userId: { $in: userIds } } : {};

  const [items, total] = await Promise.all([
    RewardPointAccountModel.find(filter)
      .populate("userId", "name email phone status")
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    RewardPointAccountModel.countDocuments(filter),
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

export async function getAdminRewardPointHistory(
  userId: string,
  input: { page: number; limit: number },
) {
  if (!Types.ObjectId.isValid(userId)) {
    throw ApiError.badRequest("Invalid customer ID.");
  }

  const page = Math.max(1, input.page);
  const limit = Math.min(100, Math.max(1, input.limit));
  const filter = { userId: new Types.ObjectId(userId) };

  const [items, total, account] = await Promise.all([
    RewardPointTransactionModel.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    RewardPointTransactionModel.countDocuments(filter),
    RewardPointAccountModel.findOne(filter).lean(),
  ]);

  return {
    account,
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export async function adjustCustomerRewardPoints(input: {
  userId: string;
  points: number;
  reason: string;
  actorId: string;
}) {
  if (!Types.ObjectId.isValid(input.userId)) {
    throw ApiError.badRequest("Invalid customer ID.");
  }

  if (!Number.isSafeInteger(input.points) || input.points === 0) {
    throw ApiError.badRequest("Adjustment must be a non-zero integer.");
  }

  if (Math.abs(input.points) > 1000000) {
    throw ApiError.badRequest("Adjustment cannot exceed 1,000,000 points.");
  }

  const reason = input.reason.trim();

  if (reason.length < 3 || reason.length > 250) {
    throw ApiError.badRequest("Reason must contain 3 to 250 characters.");
  }

  const userId = new Types.ObjectId(input.userId);
  const user = await User.findById(userId).select("_id status").lean();

  if (!user) throw ApiError.notFound("Customer not found.");

  const session = await mongoose.startSession();
  let result:
    | {
        transaction: unknown;
        balance: number;
        lifetimeEarned: number;
        lifetimeRedeemed: number;
      }
    | undefined;

  try {
    await session.withTransaction(async () => {
      await RewardPointAccountModel.updateOne(
        { userId },
        {
          $setOnInsert: {
            balance: 0,
            lifetimeEarned: 0,
            lifetimeRedeemed: 0,
          },
        },
        { upsert: true, session },
      );

      const increment = input.points;

      const account = await RewardPointAccountModel.findOneAndUpdate(
        {
          userId,
          ...(increment < 0 ? { balance: { $gte: Math.abs(increment) } } : {}),
        },
        {
          $inc: {
            balance: increment,
            ...(increment > 0
              ? { lifetimeEarned: increment }
              : { lifetimeRedeemed: Math.abs(increment) }),
          },
        },
        { returnDocument: "after", session },
      );

      if (!account) {
        throw ApiError.badRequest(
          "Insufficient points balance for this deduction.",
        );
      }

      const [transaction] = await RewardPointTransactionModel.create(
        [
          {
            userId,
            type: REWARD_POINT_TRANSACTION_TYPES.ADJUSTMENT,
            points: Math.abs(increment),
            balanceAfter: account.balance,
            description: `${increment > 0 ? "Admin credit" : "Admin debit"}: ${reason}`,
            referenceId: `ADMIN:${input.actorId}`,
          },
        ],
        { session },
      );

      result = {
        transaction,
        balance: account.balance,
        lifetimeEarned: account.lifetimeEarned,
        lifetimeRedeemed: account.lifetimeRedeemed,
      };
    });

    if (!result) {
      throw ApiError.internal("Points adjustment was not completed.");
    }

    return result;
  } finally {
    await session.endSession();
  }
}
