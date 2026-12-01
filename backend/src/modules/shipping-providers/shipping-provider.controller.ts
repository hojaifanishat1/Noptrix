import type { Request, Response, NextFunction } from "express";
import { ShippingProviderService } from "./shipping-provider.service";
import {
  createShippingProviderSchema,
  updateShippingProviderSchema,
  shippingProviderIdSchema,
  listShippingProvidersSchema,
} from "./shipping-provider.validator";

function handleError(
  error: unknown,
  res: Response,
  next: NextFunction,
) {
  if (
    error instanceof Error &&
    "statusCode" in error &&
    typeof error.statusCode === "number"
  ) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
    });
  }

  return next(error);
}

export class ShippingProviderController {
  static async create(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = createShippingProviderSchema.parse({
        body: req.body,
      });

      const provider = await ShippingProviderService.create(parsed.body);

      return res.status(201).json({
        success: true,
        message: "Shipping provider created successfully",
        data: provider,
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  }

  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = listShippingProvidersSchema.parse({
        query: req.query,
      });

      const result = await ShippingProviderService.list(parsed.query);

      return res.status(200).json({
        success: true,
        data: result.items,
        pagination: result.pagination,
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  }

  static async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = shippingProviderIdSchema.parse({
        params: req.params,
      });

      const provider = await ShippingProviderService.getById(
        parsed.params.id,
      );

      return res.status(200).json({
        success: true,
        data: provider,
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  }

  static async update(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = updateShippingProviderSchema.parse({
        params: req.params,
        body: req.body,
      });

      const provider = await ShippingProviderService.update(
        parsed.params.id,
        parsed.body,
      );

      return res.status(200).json({
        success: true,
        message: "Shipping provider updated successfully",
        data: provider,
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  }

  static async remove(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = shippingProviderIdSchema.parse({
        params: req.params,
      });

      await ShippingProviderService.remove(parsed.params.id);

      return res.status(200).json({
        success: true,
        message: "Shipping provider deleted successfully",
      });
    } catch (error) {
      return handleError(error, res, next);
    }
  }
}
