import {
  Schema,
  Types,
  model,
  models,
  type HydratedDocument,
  type Model,
} from "mongoose";

export interface ProductFamily {
  name: string;
  productIds: Types.ObjectId[];
  createdBy?: Types.ObjectId;
  updatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export type ProductFamilyDocument = HydratedDocument<ProductFamily>;

const productFamilySchema = new Schema<ProductFamily>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
    productIds: {
      type: [
        {
          type: Schema.Types.ObjectId,
          ref: "Product",
        },
      ],
      default: [],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "Admin",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

productFamilySchema.index(
  { productIds: 1 },
  {
    unique: true,
    name: "product_family_product_unique",
  },
);

export const ProductFamilyModel: Model<ProductFamily> =
  (models.ProductFamily as Model<ProductFamily>) ||
  model<ProductFamily>("ProductFamily", productFamilySchema);

export default ProductFamilyModel;
