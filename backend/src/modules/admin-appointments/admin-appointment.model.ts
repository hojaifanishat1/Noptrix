import { Document, Schema, Types, model } from "mongoose";
import { VACANCY_TYPES } from "../job-vacancies/vacancy.model";

export const ADMIN_APPOINTMENT_STATUSES = {
  INVITED: "INVITED",
  ACCEPTED: "ACCEPTED",
  ACTIVATED: "ACTIVATED",
  EXPIRED: "EXPIRED",
  REVOKED: "REVOKED",
} as const;

export type AdminAppointmentStatus =
  (typeof ADMIN_APPOINTMENT_STATUSES)[keyof typeof ADMIN_APPOINTMENT_STATUSES];

export type AdminAppointmentCategory =
  | typeof VACANCY_TYPES.ADMINISTRATOR
  | typeof VACANCY_TYPES.SUPER_ADMINISTRATOR;

export interface IAdminAppointment extends Document {
  applicationId: Types.ObjectId;
  vacancyId: Types.ObjectId;
  candidateUserId: Types.ObjectId;
  category: AdminAppointmentCategory;
  roleId: Types.ObjectId;
  email: string;
  name: string;
  tokenHash: string;
  status: AdminAppointmentStatus;
  expiresAt: Date;
  invitedBy: Types.ObjectId;
  acceptedAt?: Date;
  acceptedBy?: Types.ObjectId;
  activatedAt?: Date;
  activatedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const adminAppointmentSchema = new Schema<IAdminAppointment>(
  {
    applicationId: {
      type: Schema.Types.ObjectId,
      ref: "JobApplication",
      required: true,
      unique: true,
      index: true,
    },
    vacancyId: {
      type: Schema.Types.ObjectId,
      ref: "Vacancy",
      required: true,
      index: true,
    },
    candidateUserId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    category: {
      type: String,
      enum: [
        VACANCY_TYPES.ADMINISTRATOR,
        VACANCY_TYPES.SUPER_ADMINISTRATOR,
      ],
      required: true,
    },
    roleId: {
      type: Schema.Types.ObjectId,
      ref: "Role",
      required: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 150,
    },
    tokenHash: {
      type: String,
      required: true,
      unique: true,
      select: false,
    },
    status: {
      type: String,
      enum: Object.values(ADMIN_APPOINTMENT_STATUSES),
      default: ADMIN_APPOINTMENT_STATUSES.INVITED,
      required: true,
      index: true,
    },
    expiresAt: {
      type: Date,
      required: true,
      index: true,
    },
    invitedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    acceptedAt: Date,
    acceptedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    activatedAt: Date,
    activatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
  },
  {
    timestamps: true,
    versionKey: false,
  },
);

adminAppointmentSchema.index({ applicationId: 1 }, { unique: true });
adminAppointmentSchema.index({ vacancyId: 1, status: 1, createdAt: -1 });

export const AdminAppointment = model<IAdminAppointment>(
  "AdminAppointment",
  adminAppointmentSchema,
);
