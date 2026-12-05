import { z } from "zod";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ObjectId.");

const tokenSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{64}$/i, "Invalid invitation token.");

export const createRestrictedApplicationInvitationSchema = z
  .object({
    vacancyId: objectIdSchema,
    email: z.string().trim().toLowerCase().email().max(254),
  })
  .strict();

export const restrictedApplicationInvitationQuerySchema = z
  .object({
    vacancyId: objectIdSchema,
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
  })
  .strict();

export const restrictedApplicationInvitationIdSchema = z
  .object({
    invitationId: objectIdSchema,
  })
  .strict();

export const restrictedApplicationInvitationTokenSchema = z
  .object({
    token: tokenSchema,
  })
  .strict();

export const submitRestrictedApplicationSchema = z
  .object({
    phone: z.string().trim().min(1).max(30).optional(),
    resumeUrl: z.string().trim().url().max(2000).optional(),
    coverLetter: z.string().trim().min(1).max(10000).optional(),
  })
  .strict();

export type CreateRestrictedApplicationInvitationInput = z.infer<
  typeof createRestrictedApplicationInvitationSchema
>;
export type RestrictedApplicationInvitationQuery = z.infer<
  typeof restrictedApplicationInvitationQuerySchema
>;
export type SubmitRestrictedApplicationInput = z.infer<
  typeof submitRestrictedApplicationSchema
>;
