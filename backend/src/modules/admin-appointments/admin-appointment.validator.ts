import { z } from "zod";

const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{24}$/i, "Invalid ObjectId.");

export const createAdminAppointmentSchema = z
  .object({
    applicationId: objectIdSchema,
  })
  .strict();

export const adminAppointmentApplicationParamSchema = z
  .object({
    applicationId: objectIdSchema,
  })
  .strict();

export const adminAppointmentIdParamSchema = z
  .object({
    appointmentId: objectIdSchema,
  })
  .strict();

const tokenSchema = z
  .string()
  .trim()
  .regex(/^[a-f\d]{64}$/i, "Invalid appointment invitation token.");

export const adminAppointmentTokenParamSchema = z
  .object({
    token: tokenSchema,
  })
  .strict();
