import { Schema, model, models, type Model, Types } from "mongoose";

export const SELLER_PAYOUT_ADJUSTMENT_STATUSES = [
  "OPEN",
  "PARTIALLY_APPLIED",
  "APPLIED",
] as const;

export type SellerPayoutAdjustmentStatus =
  (typeof SELLER_PAYOUT_ADJUSTMENT_STATUSES)[number];

export interface SellerPayoutAdjustment {
  _id?: Types.ObjectId;
  sellerId: Types.ObjectId;
  orderId: Types.ObjectId;
  returnId: Types.ObjectId;
  orderItemId: Types.ObjectId;
  sourcePayoutId: Types.ObjectId;
  currency: string;
  originalAmount: number;
  remainingAmount: number;
  appliedAmount: number;
  status: SellerPayoutAdjustmentStatus;
  lastAppliedPayoutId?: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

const schema = new Schema<SellerPayoutAdjustment>(
  {
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "Seller",
      required: true,
      immutable: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      immutable: true,
    },
    returnId: {
      type: Schema.Types.ObjectId,
      ref: "ReturnRequest",
      required: true,
      immutable: true,
    },
    orderItemId: {
      type: Schema.Types.ObjectId,
      required: true,
      immutable: true,
    },
    sourcePayoutId: {
      type: Schema.Types.ObjectId,
      ref: "SellerPayout",
      required: true,
      immutable: true,
    },
    currency: {
      type: String,
      required: true,
      uppercase: true,
      minlength: 3,
      maxlength: 3,
    },
    originalAmount: { type: Number, required: true, min: 0 },
    remainingAmount: { type: Number, required: true, min: 0 },
    appliedAmount: { type: Number, required: true, min: 0, default: 0 },
    status: {
      type: String,
      enum: SELLER_PAYOUT_ADJUSTMENT_STATUSES,
      required: true,
      default: "OPEN",
      index: true,
    },
    lastAppliedPayoutId: {
      type: Schema.Types.ObjectId,
      ref: "SellerPayout",
    },
  },
  { timestamps: true, versionKey: false, strict: "throw" },
);

schema.index(
  { sellerId: 1, returnId: 1, orderItemId: 1 },
  { unique: true, name: "unique_return_seller_item_adjustment" },
);

schema.index(
  { sellerId: 1, status: 1, createdAt: 1 },
  { name: "seller_open_adjustments_fifo" },
);

export const SellerPayoutAdjustmentModel =
  (models.SellerPayoutAdjustment as Model<SellerPayoutAdjustment> | undefined) ??
  model<SellerPayoutAdjustment>(
    "SellerPayoutAdjustment",
    schema,
  );
