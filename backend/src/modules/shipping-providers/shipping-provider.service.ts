import { ShippingProvider } from "./shipping-provider.model";
import type {
  IShippingProvider,
  ShippingProviderStatus,
} from "./shipping-provider.types";

export class ShippingProviderServiceError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number,
  ) {
    super(message);
    this.name = "ShippingProviderServiceError";
  }
}

export class ShippingProviderService {
  static async create(input: Partial<IShippingProvider>) {
    const code = String(input.code ?? "").trim().toLowerCase();

    if (await ShippingProvider.exists({ code })) {
      throw new ShippingProviderServiceError(
        "A provider with this code already exists",
        409,
      );
    }

    try {
      return await ShippingProvider.create({
        ...input,
        code,
      });
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        throw new ShippingProviderServiceError(
          "A provider with this code already exists",
          409,
        );
      }
      throw error;
    }
  }

  static async getById(id: string) {
    const provider = await ShippingProvider.findById(id);

    if (!provider) {
      throw new ShippingProviderServiceError(
        "Shipping provider not found",
        404,
      );
    }

    return provider;
  }

  static async update(id: string, input: Partial<IShippingProvider>) {
    const provider = await ShippingProvider.findById(id);

    if (!provider) {
      throw new ShippingProviderServiceError(
        "Shipping provider not found",
        404,
      );
    }

    if (input.code) {
      input.code = input.code.trim().toLowerCase();

      const duplicate = await ShippingProvider.findOne({
        code: input.code,
        _id: { $ne: provider._id },
      });

      if (duplicate) {
        throw new ShippingProviderServiceError(
          "A provider with this code already exists",
          409,
        );
      }
    }

    provider.set(input);

    try {
      await provider.save();
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000
      ) {
        throw new ShippingProviderServiceError(
          "A provider with this code already exists",
          409,
        );
      }
      throw error;
    }

    return provider;
  }

  static async setStatus(id: string, status: ShippingProviderStatus) {
    return this.update(id, { status });
  }

  static async remove(id: string) {
    const provider = await ShippingProvider.findByIdAndDelete(id);

    if (!provider) {
      throw new ShippingProviderServiceError(
        "Shipping provider not found",
        404,
      );
    }

    return provider;
  }

  static async list(query: {
    page: number;
    limit: number;
    search?: string;
    status?: ShippingProviderStatus;
    sort: "newest" | "oldest" | "name";
  }) {
    const filter: Record<string, unknown> = {};

    if (query.status) filter.status = query.status;

    if (query.search) {
      const escaped = query.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [
        { name: { $regex: escaped, $options: "i" } },
        { code: { $regex: escaped, $options: "i" } },
        { description: { $regex: escaped, $options: "i" } },
      ];
    }

    const sort =
      query.sort === "oldest"
        ? { createdAt: 1 as const }
        : query.sort === "newest"
          ? { createdAt: -1 as const }
          : { name: 1 as const };

    const [items, total] = await Promise.all([
      ShippingProvider.find(filter)
        .sort(sort)
        .skip((query.page - 1) * query.limit)
        .limit(query.limit)
        .lean(),
      ShippingProvider.countDocuments(filter),
    ]);

    return {
      items,
      pagination: {
        page: query.page,
        limit: query.limit,
        total,
        totalPages: Math.ceil(total / query.limit),
      },
    };
  }
}
