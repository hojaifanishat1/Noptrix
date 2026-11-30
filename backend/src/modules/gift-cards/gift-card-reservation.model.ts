import { model, models, Schema, Types } from "mongoose";

export type GiftCardReservationStatus =
  | "RESERVED"
  | "REDEEMED"
  | "RELEASED";

export interface GiftCardReservationDocument {
  _id: Types.ObjectId;
  giftCardId: Types.ObjectId;
  customerId: Types.ObjectId;
  orderId: Types.ObjectId;
  code: string;
  amount: number;
  currency: string;
  status: GiftCardReservationStatus;
  reservedAt: Date;
  redeemedAt?: Date;
  releasedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const giftCardReservationSchema =
  new Schema<GiftCardReservationDocument>(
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
        unique: true,
      },
      code: {
        type: String,
        required: true,
        trim: true,
        uppercase: true,
      },
      amount: {
        type: Number,
        required: true,
        min: 0.01,
      },
      currency: {
        type: String,
        required: true,
        uppercase: true,
        minlength: 3,
        maxlength: 3,
      },
      status: {
        type: String,
        enum: ["RESERVED", "REDEEMED", "RELEASED"],
        required: true,
        default: "RESERVED",
        index: true,
      },
      reservedAt: {
        type: Date,
        required: true,
        default: Date.now,
      },
      redeemedAt: Date,
      releasedAt: Date,
    },
    {
      timestamps: true,
      versionKey: false,
      collection: "gift_card_reservations",
    },
  );

giftCardReservationSchema.index({
  giftCardId: 1,
  status: 1,
  createdAt: -1,
});
giftCardReservationSchema.index({
  customerId: 1,
  createdAt: -1,
});

const GiftCardReservationModel =
  models.GiftCardReservation ||
  model<GiftCardReservationDocument>(
    "GiftCardReservation",
    giftCardReservationSchema,
  );

export default GiftCardReservationModel;
