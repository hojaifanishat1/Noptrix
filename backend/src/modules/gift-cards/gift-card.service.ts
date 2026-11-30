import { randomBytes } from "node:crypto";
import { Types, type ClientSession } from "mongoose";
import GiftCardModel from "./gift-card.model";
import GiftCardTransactionModel from "./gift-card-transaction.model";
import GiftCardReservationModel from "./gift-card-reservation.model";
import type { CreateGiftCardInput, GiftCardListQuery } from "./gift-card.types";
import { ApiError } from "../../utils/ApiError";

function normalizeCode(code: string) {
  return code.trim().toUpperCase();
}

function generateGiftCardCode() {
  return `NOP-${randomBytes(12).toString("hex").toUpperCase()}`;
}

function isExpired(expiresAt?: Date | null) {
  return Boolean(expiresAt && expiresAt.getTime() <= Date.now());
}

export async function createGiftCard(
  input: CreateGiftCardInput,
  actorId?: string,
) {
  if (input.expiresAt && input.expiresAt.getTime() <= Date.now()) {
    throw ApiError.badRequest("Gift card expiry must be in the future");
  }

  // A collision is extraordinarily unlikely; still retry duplicate-key collisions.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const [giftCard] = await GiftCardModel.create([
        {
          code: generateGiftCardCode(),
          initialBalance: input.initialBalance,
          balance: input.initialBalance,
          currency: (input.currency ?? "BDT").toUpperCase(),
          expiresAt: input.expiresAt ?? null,
          recipientEmail: input.recipientEmail,
          recipientName: input.recipientName,
          note: input.note,
          status: "ACTIVE",
          createdBy: actorId ? new Types.ObjectId(actorId) : undefined,
          updatedBy: actorId ? new Types.ObjectId(actorId) : undefined,
        },
      ]);

      // Return the generated code only at issuance time.
      return giftCard;
    } catch (error: unknown) {
      const duplicateKey =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000;

      if (!duplicateKey || attempt === 2) throw error;
    }
  }

  throw ApiError.internal("Could not generate a unique gift card code");
}

export async function getGiftCardById(giftCardId: string) {
  if (!Types.ObjectId.isValid(giftCardId)) {
    throw ApiError.badRequest("Invalid gift card ID");
  }

  const card = await GiftCardModel.findById(giftCardId);

  if (!card) throw ApiError.notFound("Gift card not found");

  return card;
}

export async function listGiftCards(query: GiftCardListQuery) {
  const page = query.page ?? 1;
  const limit = query.limit ?? 20;
  const filter: Record<string, unknown> = {};

  if (query.status) filter.status = query.status;

  if (query.search) {
    const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.$or = [
      { code: { $regex: escaped, $options: "i" } },
      { recipientEmail: { $regex: escaped, $options: "i" } },
      { recipientName: { $regex: escaped, $options: "i" } },
    ];
  }

  const [items, total] = await Promise.all([
    GiftCardModel.find(filter)
      .select("-__v")
      .sort({ createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    GiftCardModel.countDocuments(filter),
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

/**
 * Customer balance preview. Do not expose recipient details or the full record.
 */
export async function getGiftCardBalance(code: string) {
  const card = await GiftCardModel.findOne({
    code: normalizeCode(code),
  }).select("code balance reservedBalance currency status expiresAt");

  if (!card) throw ApiError.notFound("Gift card not found");

  if (
    card.status !== "ACTIVE" ||
    card.balance <= 0 ||
    isExpired(card.expiresAt)
  ) {
    throw ApiError.badRequest("Gift card is not available");
  }

  const availableBalance = Math.round(
    (card.balance - Number(card.reservedBalance ?? 0)) * 100,
  ) / 100;

  if (availableBalance <= 0) {
    throw ApiError.badRequest("Gift card has no available balance");
  }

  return {
    code: card.code,
    balance: availableBalance,
    currency: card.currency,
    expiresAt: card.expiresAt ?? null,
  };
}

export async function setGiftCardStatus(
  giftCardId: string,
  status: "ACTIVE" | "INACTIVE",
  actorId?: string,
) {
  const card = await getGiftCardById(giftCardId);

  if (status === "ACTIVE" && card.balance <= 0) {
    throw ApiError.badRequest("A depleted gift card cannot be reactivated");
  }

  if (status === "ACTIVE" && isExpired(card.expiresAt)) {
    throw ApiError.badRequest("An expired gift card cannot be reactivated");
  }

  card.status = status;
  if (actorId) card.updatedBy = new Types.ObjectId(actorId);

  await card.save();
  return card;
}

/**
 * Reserve Gift Card balance for an order. This does not deduct the
 * actual balance; it reduces the amount available to other orders.
 */
export async function reserveGiftCardBalance(
  input: {
    code: string;
    amount: number;
    currency: string;
    customerId: string;
    orderId: string;
  },
  session: ClientSession,
) {
  const code = normalizeCode(input.code);
  const currency = input.currency.trim().toUpperCase();

  if (
    !Types.ObjectId.isValid(input.customerId) ||
    !Types.ObjectId.isValid(input.orderId)
  ) {
    throw ApiError.badRequest("Invalid customer or order reference");
  }

  if (
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 1e-7
  ) {
    throw ApiError.badRequest(
      "Gift Card reservation amount must be positive and have at most two decimal places",
    );
  }

  const customerId = new Types.ObjectId(input.customerId);
  const orderId = new Types.ObjectId(input.orderId);

  const existing = await GiftCardReservationModel.findOne({
    orderId,
  }).session(session);

  if (existing) {
    if (
      existing.customerId.toString() !== customerId.toString() ||
      existing.code !== code ||
      Math.round(existing.amount * 100) !== Math.round(input.amount * 100)
    ) {
      throw ApiError.conflict(
        "This order already has a different Gift Card reservation.",
      );
    }

    if (existing.status === "RESERVED") {
      return { reservation: existing, reused: true };
    }

    if (existing.status === "REDEEMED") {
      return { reservation: existing, reused: true };
    }

    throw ApiError.conflict(
      "The Gift Card reservation for this order was already released.",
    );
  }

  const now = new Date();

  const card = await GiftCardModel.findOneAndUpdate(
    {
      code,
      status: "ACTIVE",
      currency,
      $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
      $expr: {
        $gte: [
          {
            $subtract: [
              "$balance",
              { $ifNull: ["$reservedBalance", 0] },
            ],
          },
          input.amount,
        ],
      },
    },
    {
      $inc: { reservedBalance: input.amount },
    },
    {
      new: true,
      session,
      runValidators: true,
    },
  );

  if (!card) {
    throw ApiError.badRequest(
      "Gift Card is invalid, expired, wrong currency, or has insufficient available balance.",
    );
  }

  const [reservation] = await GiftCardReservationModel.create(
    [
      {
        giftCardId: card._id,
        customerId,
        orderId,
        code: card.code,
        amount: input.amount,
        currency: card.currency,
        status: "RESERVED",
        reservedAt: new Date(),
      },
    ],
    { session },
  );

  return { reservation, reused: false };
}

/**
 * Release a still-reserved Gift Card amount when its order is cancelled.
 * This function is idempotent and must be called inside the order's
 * database transaction.
 */
export async function releaseGiftCardReservation(
  orderIdInput: string,
  session: ClientSession,
) {
  if (!Types.ObjectId.isValid(orderIdInput)) {
    throw ApiError.badRequest("Invalid order reference.");
  }

  const orderId = new Types.ObjectId(orderIdInput);

  const reservation = await GiftCardReservationModel.findOne({
    orderId,
    status: "RESERVED",
  }).session(session);

  if (!reservation) {
    return { released: false };
  }

  const cardUpdate = await GiftCardModel.updateOne(
    {
      _id: reservation.giftCardId,
      reservedBalance: { $gte: reservation.amount },
    },
    {
      $inc: { reservedBalance: -reservation.amount },
    },
    { session },
  );

  if (cardUpdate.modifiedCount !== 1) {
    throw ApiError.conflict(
      "Gift Card reserved balance could not be released safely.",
    );
  }

  reservation.status = "RELEASED";
  reservation.releasedAt = new Date();
  await reservation.save({ session });

  return { released: true };
}

/**
 * Redeem the Gift Card amount for an order.
 * A reservation is consumed when present. The fallback supports orders
 * created before reservation support was deployed.
 */
export async function redeemGiftCardBalance(
  input: {
    code: string;
    amount: number;
    currency: string;
    customerId: string;
    orderId: string;
  },
  session: ClientSession,
) {
  const code = normalizeCode(input.code);
  const currency = input.currency.trim().toUpperCase();

  if (
    !Types.ObjectId.isValid(input.customerId) ||
    !Types.ObjectId.isValid(input.orderId)
  ) {
    throw ApiError.badRequest("Invalid customer or order reference");
  }

  if (
    !Number.isFinite(input.amount) ||
    input.amount <= 0 ||
    Math.abs(input.amount * 100 - Math.round(input.amount * 100)) > 1e-7
  ) {
    throw ApiError.badRequest(
      "Gift Card redemption amount must be positive and have at most two decimal places",
    );
  }

  const customerId = new Types.ObjectId(input.customerId);
  const orderId = new Types.ObjectId(input.orderId);

  const existingTransaction = await GiftCardTransactionModel.findOne({
    orderId,
    customerId,
    code,
    type: "REDEEM",
  }).session(session);

  if (existingTransaction) {
    return {
      giftCardId: String(existingTransaction.giftCardId),
      code: existingTransaction.code,
      redeemedAmount: existingTransaction.amount,
      remainingBalance: existingTransaction.balanceAfter,
      currency: existingTransaction.currency,
      transactionId: String(existingTransaction._id),
      reused: true,
    };
  }

  const reservation = await GiftCardReservationModel.findOne({
    orderId,
    customerId,
    code,
    status: "RESERVED",
  }).session(session);

  if (
    reservation &&
    Math.round(reservation.amount * 100) !== Math.round(input.amount * 100)
  ) {
    throw ApiError.conflict(
      "Gift Card redemption amount does not match its reservation.",
    );
  }

  let card;

  if (reservation) {
    card = await GiftCardModel.findOneAndUpdate(
      {
        _id: reservation.giftCardId,
        code,
        currency,
        balance: { $gte: input.amount },
        reservedBalance: { $gte: input.amount },
      },
      {
        $inc: {
          balance: -input.amount,
          reservedBalance: -input.amount,
        },
      },
      {
        new: true,
        session,
        runValidators: true,
      },
    );

    if (!card) {
      throw ApiError.conflict(
        "Reserved Gift Card balance could not be redeemed safely.",
      );
    }

    reservation.status = "REDEEMED";
    reservation.redeemedAt = new Date();
    await reservation.save({ session });
  } else {
    // Backward compatibility for orders created before reservations existed.
    const now = new Date();

    card = await GiftCardModel.findOneAndUpdate(
      {
        code,
        status: "ACTIVE",
        currency,
        balance: { $gte: input.amount },
        $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
        $expr: {
          $gte: [
            {
              $subtract: [
                "$balance",
                { $ifNull: ["$reservedBalance", 0] },
              ],
            },
            input.amount,
          ],
        },
      },
      {
        $inc: { balance: -input.amount },
      },
      {
        new: true,
        session,
        runValidators: true,
      },
    );

    if (!card) {
      throw ApiError.badRequest(
        "Gift Card is invalid, expired, wrong currency, or has insufficient available balance.",
      );
    }
  }

  const balanceAfter = Math.round(card.balance * 100) / 100;
  const balanceBefore = Math.round(
    (balanceAfter + input.amount) * 100,
  ) / 100;

  const [transaction] = await GiftCardTransactionModel.create(
    [
      {
        giftCardId: card._id,
        customerId,
        orderId,
        code: card.code,
        type: "REDEEM",
        amount: input.amount,
        balanceBefore,
        balanceAfter,
        currency: card.currency,
      },
    ],
    { session },
  );

  if (balanceAfter === 0) {
    await GiftCardModel.updateOne(
      { _id: card._id, balance: 0 },
      { $set: { status: "DEPLETED" } },
      { session },
    );
  }

  return {
    giftCardId: String(card._id),
    code: card.code,
    redeemedAmount: input.amount,
    remainingBalance: balanceAfter,
    currency: card.currency,
    transactionId: String(transaction._id),
    reused: false,
  };
}
