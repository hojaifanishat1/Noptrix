import { Types } from "mongoose";
import ProductFamilyModel from "./product-family.model";
import ProductModel from "../products/product.model";

export class ProductFamilyService {
  static async create(input: {
    name: string;
    productIds?: string[];
    adminId?: string;
  }) {
    const productIds = [...new Set(input.productIds ?? [])];

    if (productIds.some((id) => !Types.ObjectId.isValid(id))) {
      throw new Error("Invalid product ID.");
    }

    const products = await ProductModel.find({
      _id: { $in: productIds },
    }).select("_id");

    if (products.length !== productIds.length) {
      throw new Error("One or more products were not found.");
    }

    const existing = await ProductFamilyModel.findOne({
      productIds: { $in: productIds.map((id) => new Types.ObjectId(id)) },
    }).select("_id");

    if (existing) {
      throw new Error("One or more products already belong to a family.");
    }

    return ProductFamilyModel.create({
      name: input.name.trim(),
      productIds: productIds.map((id) => new Types.ObjectId(id)),
      ...(input.adminId && { createdBy: new Types.ObjectId(input.adminId) }),
    });
  }

  static async list() {
    return ProductFamilyModel.find()
      .populate("productIds")
      .sort({ updatedAt: -1 });
  }

  static async getById(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error("Invalid family ID.");
    }

    const family = await ProductFamilyModel.findById(id).populate("productIds");

    if (!family) {
      throw new Error("Product family not found.");
    }

    return family;
  }

  static async addProducts(familyId: string, productIds: string[]) {
    if (!Types.ObjectId.isValid(familyId)) {
      throw new Error("Invalid family ID.");
    }

    const ids = [...new Set(productIds)];

    if (!ids.length) {
      throw new Error("Select at least one product.");
    }

    if (ids.some((id) => !Types.ObjectId.isValid(id))) {
      throw new Error("Invalid product ID.");
    }

    const family = await ProductFamilyModel.findById(familyId);

    if (!family) {
      throw new Error("Product family not found.");
    }

    const objectIds = ids.map((id) => new Types.ObjectId(id));

    const products = await ProductModel.find({
      _id: { $in: objectIds },
    }).select("_id");

    if (products.length !== ids.length) {
      throw new Error("One or more products were not found.");
    }

    const existingMembership = await ProductFamilyModel.findOne({
      _id: { $ne: family._id },
      productIds: { $in: objectIds },
    }).select("_id");

    if (existingMembership) {
      throw new Error("A product already belongs to another family.");
    }

    const currentIds = new Set(family.productIds.map((id) => id.toString()));

    for (const id of objectIds) {
      if (!currentIds.has(id.toString())) {
        family.productIds.push(id);
      }
    }

    await family.save();
    return family.populate("productIds");
  }

  static async removeProduct(familyId: string, productId: string) {
    if (
      !Types.ObjectId.isValid(familyId) ||
      !Types.ObjectId.isValid(productId)
    ) {
      throw new Error("Invalid family or product ID.");
    }

    const family = await ProductFamilyModel.findById(familyId);

    if (!family) {
      throw new Error("Product family not found.");
    }

    family.productIds = family.productIds.filter(
      (id) => id.toString() !== productId,
    );

    await family.save();
    return family.populate("productIds");
  }

  static async updateName(id: string, name: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error("Invalid family ID.");
    }

    const family = await ProductFamilyModel.findByIdAndUpdate(
      id,
      { $set: { name: name.trim() } },
      { new: true, runValidators: true },
    ).populate("productIds");

    if (!family) {
      throw new Error("Product family not found.");
    }

    return family;
  }

  static async delete(id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new Error("Invalid family ID.");
    }

    const family = await ProductFamilyModel.findByIdAndDelete(id);

    if (!family) {
      throw new Error("Product family not found.");
    }

    // Deleting a family never deletes its products.
    return { deleted: true };
  }
}

export default ProductFamilyService;
