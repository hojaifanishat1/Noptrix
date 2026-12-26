import type { Product } from "@/features/products/product.types";

export interface ProductFamily {
  _id: string;
  name: string;
  productIds: Product[];
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductFamilyInput {
  name: string;
  productIds?: string[];
}
