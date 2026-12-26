import { z } from "zod";

const objectId = z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid MongoDB ObjectId");

export const createFamilySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    productIds: z.array(objectId).max(200).optional(),
  }).strict(),
}).strict();

export const familyIdSchema = z.object({
  params: z.object({
    id: objectId,
  }).strict(),
}).strict();

export const addFamilyProductsSchema = z.object({
  params: z.object({
    id: objectId,
  }).strict(),
  body: z.object({
    productIds: z.array(objectId).min(1).max(200),
  }).strict(),
}).strict();

export const removeFamilyProductSchema = z.object({
  params: z.object({
    id: objectId,
    productId: objectId,
  }).strict(),
}).strict();

export const updateFamilySchema = z.object({
  params: z.object({
    id: objectId,
  }).strict(),
  body: z.object({
    name: z.string().trim().min(2).max(120),
  }).strict(),
}).strict();
