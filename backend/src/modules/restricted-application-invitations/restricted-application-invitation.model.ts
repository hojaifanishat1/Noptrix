import { Document, Schema, Types, model } from "mongoose";

export const RESTRICTED_APPLICATION_INVITATION_STATUSES = {
  PENDING: "PENDING",
  ACCEPTED: "ACCEPTED",
  EXPIRED: "EXPIRED",
  REVOKED: "REVOKED",
} as const;

export type RestrictedApplicationInvitationStatus =
  (typeof RESTRICTED_APPLICATION_INVITATION_STATUSES)[keyof typeof RESTRICTED_APPLICATION_INVITATION_STATUSES];

export interface IRestrictedApplicationInvitation extends Document {
  vacancyId: Types.ObjectId;
  email: string;
  intendedUserId?: Types.ObjectId;
  tokenHash: string;
  status: RestrictedApplicationInvitationStatus;
  expiresAt: Date;
  createdBy: Types.ObjectId;
  acceptedAt?: Date;
  acceptedBy?: Types.ObjectId;
  applicationId?: Types.ObjectId;
  revokedAt?: Date;
  revokedBy?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const restrictedApplicationInvitationSchema =
  new Schema<IRestrictedApplicationInvitation>(
    {
      vacancyId: {
        type: Schema.Types.ObjectId,
        ref: "Vacancy",
        required: true,
        index: true,
      },
      email: {
        type: String,
        required: true,
        trim: true,
        lowercase: true,
        maxlength: 254,
        index: true,
      },
      intendedUserId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        index: true,
      },
      tokenHash: {
        type: String,
        required: true,
        unique: true,
        select: false,
      },
      status: {
        type: String,
        enum: Object.values(RESTRICTED_APPLICATION_INVITATION_STATUSES),
        default: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
        required: true,
        index: true,
      },
      expiresAt: {
        type: Date,
        required: true,
        index: true,
      },
      createdBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true,
      },
      acceptedAt: Date,
      acceptedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
      applicationId: {
        type: Schema.Types.ObjectId,
        ref: "JobApplication",
      },
      revokedAt: Date,
      revokedBy: {
        type: Schema.Types.ObjectId,
        ref: "User",
      },
    },
    {
      timestamps: true,
      versionKey: false,
    },
  );

restrictedApplicationInvitationSchema.index(
  { applicationId: 1 },
  { unique: true, sparse: true },
);
restrictedApplicationInvitationSchema.index({
  vacancyId: 1,
  email: 1,
  status: 1,
  createdAt: -1,
});

export const RestrictedApplicationInvitation =
  model<IRestrictedApplicationInvitation>(
    "RestrictedApplicationInvitation",
    restrictedApplicationInvitationSchema,
  );
