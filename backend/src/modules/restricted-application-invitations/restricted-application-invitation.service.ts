import { createHash, randomBytes } from "crypto";
import { startSession, Types } from "mongoose";

import { env } from "../../config/env";
import { sendEmail } from "../../services/email.service";
import { ApiError } from "../../utils/ApiError";
import { createAuditLog } from "../audit-logs/audit-log.service";
import { createJobApplication } from "../job-applications/application.service";
import {
  Vacancy,
  VACANCY_STATUSES,
  VACANCY_TYPES,
} from "../job-vacancies/vacancy.model";
import { User } from "../users/user.model";
import {
  RestrictedApplicationInvitation,
  RESTRICTED_APPLICATION_INVITATION_STATUSES,
} from "./restricted-application-invitation.model";
import type {
  CreateRestrictedApplicationInvitationInput,
  RestrictedApplicationInvitationQuery,
  SubmitRestrictedApplicationInput,
} from "./restricted-application-invitation.validator";

const INVITATION_EXPIRY_HOURS = 72;

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

const validateObjectId = (value: string, fieldName: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest(`Invalid ${fieldName}.`);
  }
  return new Types.ObjectId(value);
};

const validateRestrictedVacancy = async (
  vacancyId: Types.ObjectId,
  requireOpen = true,
) => {
  const vacancy = await Vacancy.findById(vacancyId)
    .select(
      "title jobTitle department vacancyType description responsibilities requirements qualifications skills employmentType location isRemote salaryType salaryMin salaryMax salaryCurrency applicationDeadline status",
    )
    .lean()
    .exec();

  if (
    !vacancy ||
    (vacancy.vacancyType !== VACANCY_TYPES.ADMINISTRATOR &&
      vacancy.vacancyType !== VACANCY_TYPES.SUPER_ADMINISTRATOR)
  ) {
    throw ApiError.notFound("Restricted vacancy not found.");
  }

  if (requireOpen && vacancy.status !== VACANCY_STATUSES.OPEN) {
    throw ApiError.badRequest(
      "Private application invitations require an open vacancy.",
      { code: "RESTRICTED_VACANCY_NOT_OPEN" },
    );
  }

  if (
    requireOpen &&
    vacancy.applicationDeadline &&
    vacancy.applicationDeadline.getTime() <= Date.now()
  ) {
    throw ApiError.badRequest("The application deadline has passed.");
  }

  return vacancy;
};

const findPendingInvitation = async (token: string) => {
  const invitation = await RestrictedApplicationInvitation.findOne({
    tokenHash: hashToken(token),
  }).exec();

  if (
    !invitation ||
    invitation.status !== RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING
  ) {
    throw ApiError.notFound("Private application invitation not found.");
  }

  if (invitation.expiresAt.getTime() <= Date.now()) {
    await RestrictedApplicationInvitation.updateOne(
      {
        _id: invitation._id,
        status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
      },
      {
        $set: { status: RESTRICTED_APPLICATION_INVITATION_STATUSES.EXPIRED },
      },
    ).exec();
    throw ApiError.notFound("Private application invitation not found.");
  }

  return invitation;
};

const validateInvitedUser = async (
  userId: string,
  invitation: InstanceType<typeof RestrictedApplicationInvitation>,
) => {
  const userObjectId = validateObjectId(userId, "user ID");
  const user = await User.findById(userObjectId)
    .select("name email isEmailVerified status")
    .lean()
    .exec();

  if (
    !user ||
    user.status !== "ACTIVE" ||
    user.isEmailVerified !== true ||
    normalizeEmail(user.email ?? "") !== invitation.email ||
    (invitation.intendedUserId &&
      !invitation.intendedUserId.equals(user._id))
  ) {
    throw ApiError.forbidden(
      "This invitation is not available to the authenticated account.",
      { code: "INVITATION_ACCOUNT_MISMATCH" },
    );
  }

  return user;
};

export const createRestrictedApplicationInvitation = async (
  ownerId: string,
  input: CreateRestrictedApplicationInvitationInput,
) => {
  const ownerObjectId = validateObjectId(ownerId, "owner ID");
  const vacancyObjectId = validateObjectId(input.vacancyId, "vacancy ID");
  const vacancy = await validateRestrictedVacancy(vacancyObjectId);
  const email = normalizeEmail(input.email);
  const existingUser = await User.findOne({ email }).select("_id").lean().exec();

  const existingInvitation = await RestrictedApplicationInvitation.findOne({
    vacancyId: vacancyObjectId,
    email,
    status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
    expiresAt: { $gt: new Date() },
  })
    .select("_id")
    .lean()
    .exec();

  if (existingInvitation) {
    throw ApiError.conflict(
      "A pending private application invitation already exists for this candidate.",
      { code: "RESTRICTED_INVITATION_ALREADY_PENDING" },
    );
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + INVITATION_EXPIRY_HOURS * 60 * 60 * 1000,
  );
  const invitation = await RestrictedApplicationInvitation.create({
    vacancyId: vacancyObjectId,
    email,
    ...(existingUser ? { intendedUserId: existingUser._id } : {}),
    tokenHash: hashToken(token),
    status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
    expiresAt,
    createdBy: ownerObjectId,
  });

  await createAuditLog({
    actorId: ownerId,
    actorType: "OWNER",
    actorRole: "OWNER",
    action: "INVITATION_CREATED",
    resource: "restricted-application-invitation",
    resourceId: invitation._id.toString(),
    description: "Private restricted-vacancy application invitation created.",
    metadata: {
      vacancyType: vacancy.vacancyType,
      email,
      vacancyId: vacancy._id.toString(),
      expiresAt: expiresAt.toISOString(),
    },
  });

  const applicationUrl = `${env.APP_URL.replace(/\/+$/, "")}/jobs/invitation/${token}`;
  try {
    await sendEmail({
      to: email,
      subject: `Private NOPTRIX application invitation: ${vacancy.title}`,
      text:
        `Hello,\n\n` +
        `You have been invited to apply privately for ${vacancy.title} at NOPTRIX.\n\n` +
        `Sign in or create a NOPTRIX account using this email address, then continue here: ${applicationUrl}\n\n` +
        `This invitation expires in ${INVITATION_EXPIRY_HOURS} hours.`,
    });
  } catch (error) {
    await RestrictedApplicationInvitation.updateOne(
      {
        _id: invitation._id,
        status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
      },
      {
        $set: {
          status: RESTRICTED_APPLICATION_INVITATION_STATUSES.REVOKED,
          revokedAt: new Date(),
          revokedBy: ownerObjectId,
        },
      },
    ).exec();
    await createAuditLog({
      actorId: ownerId,
      actorType: "OWNER",
      actorRole: "OWNER",
      action: "INVITATION_REVOKED",
      resource: "restricted-application-invitation",
      resourceId: invitation._id.toString(),
      description: "Private application invitation revoked after delivery failure.",
      metadata: { vacancyType: vacancy.vacancyType },
      success: false,
    });
    throw error;
  }

  return {
    invitationId: invitation._id.toString(),
    vacancyType: vacancy.vacancyType,
    email,
    expiresAt,
    status: invitation.status,
  };
};

export const getRestrictedApplicationInvitation = async (
  token: string,
  userId: string,
) => {
  const invitation = await findPendingInvitation(token);
  const user = await validateInvitedUser(userId, invitation);
  const vacancy = await validateRestrictedVacancy(invitation.vacancyId);

  return {
    title: vacancy.title,
    jobTitle: vacancy.jobTitle,
    department: vacancy.department,
    vacancyType: vacancy.vacancyType,
    description: vacancy.description,
    responsibilities: vacancy.responsibilities,
    requirements: vacancy.requirements,
    qualifications: vacancy.qualifications,
    skills: vacancy.skills,
    employmentType: vacancy.employmentType,
    location: vacancy.location,
    isRemote: vacancy.isRemote,
    salaryType: vacancy.salaryType,
    salaryMin: vacancy.salaryMin,
    salaryMax: vacancy.salaryMax,
    salaryCurrency: vacancy.salaryCurrency,
    applicationDeadline: vacancy.applicationDeadline,
    candidateName: user.name,
  };
};

export const submitRestrictedApplication = async (
  token: string,
  userId: string,
  input: SubmitRestrictedApplicationInput,
) => {
  const applicantObjectId = validateObjectId(userId, "user ID");
  const session = await startSession();
  let submittedApplication:
    | Awaited<ReturnType<typeof createJobApplication>>
    | undefined;

  try {
    await session.withTransaction(async () => {
      const invitation = await RestrictedApplicationInvitation.findOne({
        tokenHash: hashToken(token),
        status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
        expiresAt: { $gt: new Date() },
      })
        .session(session)
        .exec();

      if (!invitation) {
        throw ApiError.notFound("Private application invitation not found.");
      }

      const user = await User.findById(applicantObjectId)
        .select("name email isEmailVerified status")
        .session(session)
        .lean()
        .exec();

      if (
        !user ||
        user.status !== "ACTIVE" ||
        user.isEmailVerified !== true ||
        normalizeEmail(user.email ?? "") !== invitation.email ||
        (invitation.intendedUserId &&
          !invitation.intendedUserId.equals(user._id))
      ) {
        throw ApiError.forbidden(
          "This invitation is not available to the authenticated account.",
          { code: "INVITATION_ACCOUNT_MISMATCH" },
        );
      }

      const vacancy = await Vacancy.findById(invitation.vacancyId)
        .select("vacancyType status applicationDeadline")
        .session(session)
        .lean()
        .exec();

      if (
        !vacancy ||
        (vacancy.vacancyType !== VACANCY_TYPES.ADMINISTRATOR &&
          vacancy.vacancyType !== VACANCY_TYPES.SUPER_ADMINISTRATOR) ||
        vacancy.status !== VACANCY_STATUSES.OPEN ||
        (vacancy.applicationDeadline &&
          vacancy.applicationDeadline.getTime() <= Date.now())
      ) {
        throw ApiError.badRequest(
          "This restricted vacancy is no longer accepting applications.",
          { code: "RESTRICTED_VACANCY_NOT_OPEN" },
        );
      }

      const application = await createJobApplication(
        applicantObjectId.toString(),
        {
          vacancyId: invitation.vacancyId.toString(),
          name: user.name,
          email: normalizeEmail(user.email ?? ""),
          phone: input.phone,
          resumeUrl: input.resumeUrl,
          coverLetter: input.coverLetter,
        },
        invitation._id,
        session,
      );
      submittedApplication = application;

      const accepted = await RestrictedApplicationInvitation.findOneAndUpdate(
        {
          _id: invitation._id,
          status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
          expiresAt: { $gt: new Date() },
          email: normalizeEmail(user.email ?? ""),
          ...(invitation.intendedUserId
            ? { intendedUserId: applicantObjectId }
            : {}),
        },
        {
          $set: {
            status: RESTRICTED_APPLICATION_INVITATION_STATUSES.ACCEPTED,
            acceptedAt: new Date(),
            acceptedBy: applicantObjectId,
            applicationId: application._id,
          },
        },
        { new: true, session },
      ).exec();

      if (!accepted) {
        throw ApiError.conflict(
          "This private application invitation has already been used.",
          { code: "RESTRICTED_INVITATION_ALREADY_USED" },
        );
      }

      await createAuditLog(
        {
          actorId: applicantObjectId.toString(),
          actorType: "USER",
          action: "INVITATION_ACCEPTED",
          resource: "restricted-application-invitation",
          resourceId: invitation._id.toString(),
          description: "Private application invitation accepted.",
          metadata: {
            vacancyType: vacancy.vacancyType,
            applicationId: application._id.toString(),
          },
        },
        session,
      );

      await createAuditLog(
        {
          actorId: applicantObjectId.toString(),
          actorType: "USER",
          action: "CREATE",
          resource: "job-application",
          resourceId: application._id.toString(),
          description: "Restricted vacancy application submitted.",
          metadata: {
            vacancyType: vacancy.vacancyType,
            restrictedInvitationId: invitation._id.toString(),
          },
        },
        session,
      );
    });
  } finally {
    await session.endSession();
  }

  if (!submittedApplication) {
    throw ApiError.internal("Restricted application submission failed.");
  }

  return submittedApplication;
};

export const listRestrictedApplicationInvitations = async (
  query: RestrictedApplicationInvitationQuery,
) => {
  const vacancyId = validateObjectId(query.vacancyId, "vacancy ID");
  await validateRestrictedVacancy(vacancyId, false);
  const skip = (query.page - 1) * query.limit;
  const filter = { vacancyId };

  const [items, total] = await Promise.all([
    RestrictedApplicationInvitation.find(filter)
      .select("-tokenHash")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(query.limit)
      .lean()
      .exec(),
    RestrictedApplicationInvitation.countDocuments(filter).exec(),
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
};

export const revokeRestrictedApplicationInvitation = async (
  ownerId: string,
  invitationId: string,
) => {
  const ownerObjectId = validateObjectId(ownerId, "owner ID");
  const invitationObjectId = validateObjectId(
    invitationId,
    "invitation ID",
  );
  const invitation = await RestrictedApplicationInvitation.findOneAndUpdate(
    {
      _id: invitationObjectId,
      status: RESTRICTED_APPLICATION_INVITATION_STATUSES.PENDING,
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        status: RESTRICTED_APPLICATION_INVITATION_STATUSES.REVOKED,
        revokedAt: new Date(),
        revokedBy: ownerObjectId,
      },
    },
    { new: true },
  )
    .select("-tokenHash")
    .exec();

  if (!invitation) {
    throw ApiError.notFound(
      "Pending private application invitation not found.",
    );
  }

  await createAuditLog({
    actorId: ownerId,
    actorType: "OWNER",
    actorRole: "OWNER",
    action: "INVITATION_REVOKED",
    resource: "restricted-application-invitation",
    resourceId: invitation._id.toString(),
    description: "Private application invitation revoked.",
    metadata: { vacancyId: invitation.vacancyId.toString() },
  });

  return invitation;
};
