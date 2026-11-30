import { model, models, Schema, Types } from "mongoose";

export interface GiftCardTransactionDocument {
  _id: Types.ObjectId;
  giftCardId: Types.ObjectId;
  customerId: Types.ObjectId;
  orderId: Types.ObjectId;
  refundId?: Types.ObjectId;
  code: string;
  type: "REDEEM" | "REFUND";
  amount: number;
  balanceBefore: number;
  balanceAfter: number;
  currency: string;
  createdAt: Date;
  updatedAt: Date;
}

const giftCardTransactionSchema = new Schema<GiftCardTransactionDocument>(
  {
    giftCardId: {
      type: Schema.Types.ObjectId,
      ref: "GiftCard",
      required: true,
      index: true,
    },
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      index: true,
    },
    refundId: {
      type: Schema.Types.ObjectId,
      ref: "Refund",
      immutable: true,
      index: true,
    },
    code: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    type: {
      type: String,
      enum: ["REDEEM", "REFUND"],
      required: true,
      default: "REDEEM",
    },
    amount: {
      type: Number,
      required: true,
      min: 0.01,
    },
    balanceBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    balanceAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    collection: "gift_card_transactions",
  },
);

giftCardTransactionSchema.index(
  { giftCardId: 1, orderId: 1, type: 1 },
  { unique: true, name: "unique_gift_card_redemption_per_order" },
);

giftCardTransactionSchema.index(
  { giftCardId: 1, refundId: 1, type: 1 },
  {
    unique: true,
    partialFilterExpression: {
      refundId: { $type: "objectId" },
      type: "REFUND",
    },
    name: "unique_gift_card_refund_credit",
  },
);

giftCardTransactionSchema.index({ customerId: 1, createdAt: -1 });
giftCardTransactionSchema.index({ orderId: 1, createdAt: -1 });

const GiftCardTransactionModel =
  models.GiftCardTransaction ||
  model<GiftCardTransactionDocument>(
    "GiftCardTransaction",
    giftCardTransactionSchema,
  );

export default GiftCardTransactionModel;
