import { Schema, model, models, type Model } from "mongoose";
import {
  SHIPPING_PROVIDER_STATUSES,
  type IShippingProvider,
} from "./shipping-provider.types";

const shippingProviderSchema = new Schema<IShippingProvider>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      minlength: 2,
      maxlength: 50,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    website: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    trackingUrlTemplate: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
    supportsTracking: {
      type: Boolean,
      default: false,
      required: true,
    },
    status: {
      type: String,
      enum: SHIPPING_PROVIDER_STATUSES,
      default: "active",
      required: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    optimisticConcurrency: true,
  },
);

shippingProviderSchema.index({ name: 1 });
shippingProviderSchema.index({ status: 1, name: 1 });

export const ShippingProvider: Model<IShippingProvider> =
  (models.ShippingProvider as Model<IShippingProvider>) ||
  model<IShippingProvider>("ShippingProvider", shippingProviderSchema);
