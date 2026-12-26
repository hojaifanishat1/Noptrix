import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler";
import { ApiResponse } from "../../utils/ApiResponse";
import ProductFamilyService from "./product-family.service";

function param(req: Request, key: string): string {
  const value = req.params[key];
  const result = Array.isArray(value) ? value[0] : value;

  if (!result) {
    throw new Error(`Missing route parameter: ${key}`);
  }

  return result;
}

export const createFamilyController = asyncHandler(
  async (req: Request, res: Response) => {
    const family = await ProductFamilyService.create({
      ...req.body,
      adminId: req.adminAuth?.adminId,
    });

    res.status(201).json(
      ApiResponse.created(family, "Product family created successfully.").serialize(),
    );
  },
);

export const listFamiliesController = asyncHandler(
  async (_req: Request, res: Response) => {
    const families = await ProductFamilyService.list();

    res.status(200).json(
      ApiResponse.ok(families, "Product families fetched successfully.").serialize(),
    );
  },
);

export const getFamilyController = asyncHandler(
  async (req: Request, res: Response) => {
    const family = await ProductFamilyService.getById(param(req, "id"));

    res.status(200).json(
      ApiResponse.ok(family, "Product family fetched successfully.").serialize(),
    );
  },
);

export const updateFamilyController = asyncHandler(
  async (req: Request, res: Response) => {
    const family = await ProductFamilyService.updateName(
      param(req, "id"),
      req.body.name,
    );

    res.status(200).json(
      ApiResponse.ok(family, "Product family updated successfully.").serialize(),
    );
  },
);

export const addFamilyProductsController = asyncHandler(
  async (req: Request, res: Response) => {
    const family = await ProductFamilyService.addProducts(
      param(req, "id"),
      req.body.productIds,
    );

    res.status(200).json(
      ApiResponse.ok(family, "Products added to family successfully.").serialize(),
    );
  },
);

export const removeFamilyProductController = asyncHandler(
  async (req: Request, res: Response) => {
    const family = await ProductFamilyService.removeProduct(
      param(req, "id"),
      param(req, "productId"),
    );

    res.status(200).json(
      ApiResponse.ok(family, "Product removed from family successfully.").serialize(),
    );
  },
);

export const deleteFamilyController = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await ProductFamilyService.delete(param(req, "id"));

    res.status(200).json(
      ApiResponse.ok(result, "Product family deleted successfully.").serialize(),
    );
  },
);
