import { Types } from "mongoose";

import { ApiError } from "../../utils/ApiError";
import {
  uploadBufferToCloudinary,
  deleteFromCloudinary,
} from "../../services/cloudinary.service";
import ProductModel from "../products/product.model";
import ProductVariantModel from "../product-variants/variant.model";
import ProductImageModel from "./image.model";

import type {
  ImageListQuery,
  ImageUpdateBody,
  ImageUploadBody,
} from "./image.validator";

const MAX_UPLOADS = 20;

type UploadedAsset = Awaited<ReturnType<typeof uploadBufferToCloudinary>>;

function toObjectId(value: string, label: string): Types.ObjectId {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest(`Invalid ${label}.`);
  }

  return new Types.ObjectId(value);
}

function imageScope(
  productId: Types.ObjectId,
  variantId?: Types.ObjectId,
) {
  return {
    productId,
    ...(variantId
      ? { variantId }
      : { variantId: { $exists: false } }),
  };
}

async function ensureProductExists(productId: string): Promise<void> {
  const exists = await ProductModel.exists({
    _id: toObjectId(productId, "product ID"),
  });

  if (!exists) {
    throw ApiError.notFound("Product not found.");
  }
}

async function ensureVariantBelongsToProduct(
  productId: Types.ObjectId,
  variantId: string,
): Promise<Types.ObjectId> {
  const variantObjectId = toObjectId(variantId, "variant ID");

  const variant = await ProductVariantModel.findOne({
    _id: variantObjectId,
    productId,
  })
    .select("_id")
    .lean()
    .exec();

  if (!variant) {
    throw ApiError.badRequest(
      "The selected variant does not belong to this product.",
    );
  }

  return variantObjectId;
}

async function getImageOrFail(productId: string, imageId: string) {
  const productObjectId = toObjectId(productId, "product ID");
  const imageObjectId = toObjectId(imageId, "image ID");

  const image = await ProductImageModel.findOne({
    _id: imageObjectId,
    productId: productObjectId,
  }).exec();

  if (!image) {
    throw ApiError.notFound("Product image not found.");
  }

  return image;
}

async function makePrimary(
  productId: Types.ObjectId,
  imageId: Types.ObjectId,
  variantId?: Types.ObjectId,
): Promise<void> {
  const scope = imageScope(productId, variantId);
  const session = await ProductImageModel.db.startSession();

  try {
    await session.withTransaction(async () => {
      await ProductImageModel.updateMany(
        { ...scope, isPrimary: true, _id: { $ne: imageId } },
        { $set: { isPrimary: false } },
        { session },
      ).exec();

      const result = await ProductImageModel.updateOne(
        { ...scope, _id: imageId },
        { $set: { isPrimary: true } },
        { session },
      ).exec();

      if (result.matchedCount !== 1) {
        throw ApiError.notFound("Product image not found.");
      }
    });
  } finally {
    await session.endSession();
  }
}

async function cleanupUploadedAssets(assets: UploadedAsset[]): Promise<void> {
  await Promise.allSettled(
    assets.map((asset) => deleteFromCloudinary(asset.publicId, "image")),
  );
}

export async function uploadProductImages(
  productId: string,
  files: Express.Multer.File[],
  input: ImageUploadBody,
) {
  await ensureProductExists(productId);

  if (!Array.isArray(files) || files.length === 0) {
    throw ApiError.badRequest("At least one image file is required.");
  }

  if (files.length > MAX_UPLOADS) {
    throw ApiError.badRequest(
      `You can upload at most ${MAX_UPLOADS} images per request.`,
    );
  }

  if (input.primaryIndex !== undefined && input.primaryIndex >= files.length) {
    throw ApiError.badRequest("primaryIndex must refer to an uploaded image.");
  }

  const productObjectId = toObjectId(productId, "product ID");

  const variantObjectId = input.variantId
    ? await ensureVariantBelongsToProduct(productObjectId, input.variantId)
    : undefined;

  const scope = imageScope(productObjectId, variantObjectId);

  const [existingCount, existingPrimary] = await Promise.all([
    ProductImageModel.countDocuments(scope).exec(),
    ProductImageModel.findOne({ ...scope, isPrimary: true })
      .select("_id")
      .lean()
      .exec(),
  ]);

  const assets: UploadedAsset[] = [];

  try {
    for (const file of files) {
      if (!file.buffer?.length) {
        throw ApiError.badRequest(
          `Image "${file.originalname}" has no file content.`,
        );
      }

      const asset = await uploadBufferToCloudinary(
        {
          buffer: file.buffer,
          filename: file.originalname,
          mimeType: file.mimetype,
        },
        {
          folder: variantObjectId
            ? `noptrix/products/${productId}/variants/${variantObjectId.toString()}`
            : `noptrix/products/${productId}`,
          resourceType: "image",
          useUniqueFilename: true,
        },
      );

      assets.push(asset);
    }
  } catch (error) {
    await cleanupUploadedAssets(assets);
    throw error;
  }

  const shouldSetPrimary =
    input.primaryIndex !== undefined ||
    (!existingPrimary && existingCount === 0);

  const documents = assets.map((asset, index) => ({
    productId: productObjectId,
    ...(variantObjectId ? { variantId: variantObjectId } : {}),
    url: asset.secureUrl,
    publicId: asset.publicId,
    alt: input.alt?.trim() ?? "",
    // Set the primary image after insertion to avoid unique-index conflicts.
    isPrimary: false,
    sortOrder: existingCount + index,
    width: asset.width,
    height: asset.height,
    format: asset.format,
    bytes: asset.bytes,
  }));

  let created: Awaited<ReturnType<typeof ProductImageModel.insertMany>> = [];

  try {
    created = await ProductImageModel.insertMany(documents);

    if (shouldSetPrimary) {
      const primaryImage = created[input.primaryIndex ?? 0];

      if (!primaryImage) {
        throw ApiError.internal("Unable to select the primary image.");
      }

      await makePrimary(
        productObjectId,
        primaryImage._id as Types.ObjectId,
        variantObjectId,
      );
    }

    return created;
  } catch (error) {
    if (created.length > 0) {
      await ProductImageModel.deleteMany({
        _id: { $in: created.map((image) => image._id) },
        ...scope,
      })
        .exec()
        .catch(() => undefined);
    }

    await cleanupUploadedAssets(assets);

    if (existingPrimary?._id) {
      await ProductImageModel.updateOne(
        { _id: existingPrimary._id, ...scope },
        { $set: { isPrimary: true } },
      )
        .exec()
        .catch(() => undefined);
    }

    throw error;
  }
}

export async function listProductImages(
  productId: string,
  query: ImageListQuery,
) {
  await ensureProductExists(productId);

  const productObjectId = toObjectId(productId, "product ID");
  const variantObjectId = query.variantId
    ? await ensureVariantBelongsToProduct(productObjectId, query.variantId)
    : undefined;

  const filter = imageScope(productObjectId, variantObjectId);
  const skip = (query.page - 1) * query.limit;

  const [items, total] = await Promise.all([
    ProductImageModel.find(filter)
      .sort({ isPrimary: -1, sortOrder: 1, createdAt: 1, _id: 1 })
      .skip(skip)
      .limit(query.limit)
      .lean()
      .exec(),
    ProductImageModel.countDocuments(filter).exec(),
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

export async function getProductImage(productId: string, imageId: string) {
  await ensureProductExists(productId);
  return getImageOrFail(productId, imageId);
}

export async function updateProductImage(
  productId: string,
  imageId: string,
  input: ImageUpdateBody,
) {
  const image = await getImageOrFail(productId, imageId);
  const variantId = image.variantId as Types.ObjectId | undefined;

  if (input.isPrimary === true) {
    await makePrimary(image.productId, image._id as Types.ObjectId, variantId);
    image.isPrimary = true;
  } else if (input.isPrimary === false && image.isPrimary) {
    const scope = imageScope(image.productId, variantId);

    const replacement = await ProductImageModel.findOne({
      ...scope,
      _id: { $ne: image._id },
    })
      .sort({ sortOrder: 1, createdAt: 1, _id: 1 })
      .exec();

    if (replacement) {
      await makePrimary(
        image.productId,
        replacement._id as Types.ObjectId,
        variantId,
      );
    }

    image.isPrimary = false;
  }

  if (input.alt !== undefined) image.alt = input.alt.trim();
  if (input.sortOrder !== undefined) image.sortOrder = input.sortOrder;

  await image.save();
  return image;
}

export async function deleteProductImage(productId: string, imageId: string) {
  const image = await getImageOrFail(productId, imageId);

  const deletedImageId = image._id.toString();
  const productObjectId = image.productId;
  const variantId = image.variantId as Types.ObjectId | undefined;
  const scope = imageScope(productObjectId, variantId);
  const publicId = image.publicId;
  const wasPrimary = image.isPrimary;

  await image.deleteOne();

  let nextPrimaryImageId: string | null = null;

  if (wasPrimary) {
    const nextImage = await ProductImageModel.findOne(scope)
      .sort({ sortOrder: 1, createdAt: 1, _id: 1 })
      .exec();

    if (nextImage) {
      await makePrimary(
        productObjectId,
        nextImage._id as Types.ObjectId,
        variantId,
      );
      nextPrimaryImageId = nextImage._id.toString();
    }
  }

  let storageCleanupPending = false;

  if (publicId) {
    try {
      await deleteFromCloudinary(publicId, "image");
    } catch {
      storageCleanupPending = true;
    }
  }

  return {
    id: deletedImageId,
    deleted: true,
    nextPrimaryImageId,
    storageCleanupPending,
  };
}
