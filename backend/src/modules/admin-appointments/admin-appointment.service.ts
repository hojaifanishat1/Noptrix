import { createHash, randomBytes } from "crypto";
import { startSession, Types } from "mongoose";

import { env } from "../../config/env";
import { sendEmail } from "../../services/email.service";
import { ApiError } from "../../utils/ApiError";
import { Admin, ADMIN_STATUSES } from "../admins/admin.model";
import { createAuditLog } from "../audit-logs/audit-log.service";
import { JobApplication } from "../job-applications/application.model";
import {
  Vacancy,
  VACANCY_TYPES,
} from "../job-vacancies/vacancy.model";
import { Role, ROLE_STATUSES } from "../roles/role.model";
import { User } from "../users/user.model";
import {
  AdminAppointment,
  ADMIN_APPOINTMENT_STATUSES,
  type AdminAppointmentCategory,
} from "./admin-appointment.model";

const APPOINTMENT_EXPIRY_HOURS = 72;

const normalizeEmail = (email: string): string => email.trim().toLowerCase();

const hashToken = (token: string): string =>
  createHash("sha256").update(token).digest("hex");

const validateObjectId = (value: string, fieldName: string): Types.ObjectId => {
  if (!Types.ObjectId.isValid(value)) {
    throw ApiError.badRequest(`Invalid ${fieldName}.`);
  }
  return new Types.ObjectId(value);
};

const isRestrictedCategory = (
  value: string,
): value is AdminAppointmentCategory =>
  value === VACANCY_TYPES.ADMINISTRATOR ||
  value === VACANCY_TYPES.SUPER_ADMINISTRATOR;

const getRoleForCategory = async (
  category: AdminAppointmentCategory,
  session?: import("mongoose").ClientSession,
) => {
  const slug =
    category === VACANCY_TYPES.ADMINISTRATOR ? "admin" : "super-admin";
  const roleQuery = Role.findOne({
    slug,
    status: ROLE_STATUSES.ACTIVE,
    isSystemRole: true,
  });
  if (session) roleQuery.session(session);
  const role = await roleQuery.exec();

  if (!role) {
    throw ApiError.conflict(
      `The system role required for ${category} appointments is unavailable.`,
      { code: "ADMIN_APPOINTMENT_ROLE_UNAVAILABLE" },
    );
  }

  return role;
};

const requireSelectedApplication = async (
  applicationId: Types.ObjectId,
  session?: import("mongoose").ClientSession,
) => {
  const applicationQuery = JobApplication.findById(applicationId);
  if (session) applicationQuery.session(session);
  const application = await applicationQuery.exec();

  if (!application) {
    throw ApiError.notFound("Job application not found.");
  }
  if (application.status !== "SELECTED") {
    throw ApiError.badRequest(
      "Only Owner-approved, selected applicants can receive an appointment.",
      { code: "ADMIN_APPOINTMENT_APPLICATION_NOT_SELECTED" },
    );
  }

  const vacancyQuery = Vacancy.findById(application.vacancyId);
  if (session) vacancyQuery.session(session);
  const vacancy = await vacancyQuery.exec();
  if (
    !vacancy ||
    !isRestrictedCategory(vacancy.vacancyType)
  ) {
    throw ApiError.badRequest(
      "Appointments are only available for Administrator vacancies.",
      { code: "ADMIN_APPOINTMENT_CATEGORY_INVALID" },
    );
  }

  return { application, vacancy, category: vacancy.vacancyType };
};

const requireActiveCandidate = async (
  applicantId: Types.ObjectId,
  expectedEmail: string,
  session?: import("mongoose").ClientSession,
) => {
  const userQuery = User.findById(applicantId).select(
    "name email isEmailVerified status",
  );
  if (session) userQuery.session(session);
  const user = await userQuery.exec();

  if (
    !user ||
    user.status !== "ACTIVE" ||
    user.isEmailVerified !== true ||
    normalizeEmail(user.email ?? "") !== normalizeEmail(expectedEmail)
  ) {
    throw ApiError.conflict(
      "The selected applicant account is not eligible for an appointment.",
      { code: "ADMIN_APPOINTMENT_CANDIDATE_MISMATCH" },
    );
  }

  return user;
};

export const createAdminAppointment = async (
  ownerId: string,
  applicationId: string,
) => {
  const ownerObjectId = validateObjectId(ownerId, "owner ID");
  const applicationObjectId = validateObjectId(
    applicationId,
    "application ID",
  );
  const { application, vacancy, category } =
    await requireSelectedApplication(applicationObjectId);
  const candidate = await requireActiveCandidate(
    application.applicantId,
    application.email,
  );
  const role = await getRoleForCategory(category);

  if (await Admin.exists({ userId: candidate._id })) {
    throw ApiError.conflict(
      "This candidate already has an Admin account.",
      { code: "ADMIN_APPOINTMENT_ACCOUNT_EXISTS" },
    );
  }

  const previousAppointment = await AdminAppointment.findOne({
    applicationId: application._id,
  }).exec();

  if (
    previousAppointment &&
    previousAppointment.status !== ADMIN_APPOINTMENT_STATUSES.EXPIRED &&
    previousAppointment.status !== ADMIN_APPOINTMENT_STATUSES.REVOKED
  ) {
    throw ApiError.conflict(
      "An appointment invitation already exists for this application.",
      { code: "ADMIN_APPOINTMENT_ALREADY_EXISTS" },
    );
  }

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(
    Date.now() + APPOINTMENT_EXPIRY_HOURS * 60 * 60 * 1000,
  );
  let invitation: InstanceType<typeof AdminAppointment> | null;
  try {
    invitation = previousAppointment
      ? await AdminAppointment.findOneAndUpdate(
          {
            _id: previousAppointment._id,
            status: {
              $in: [
                ADMIN_APPOINTMENT_STATUSES.EXPIRED,
                ADMIN_APPOINTMENT_STATUSES.REVOKED,
              ],
            },
          },
          {
            $set: {
              vacancyId: vacancy._id,
              candidateUserId: candidate._id,
              category,
              roleId: role._id,
              email: normalizeEmail(candidate.email ?? ""),
              name: candidate.name,
              tokenHash: hashToken(token),
              status: ADMIN_APPOINTMENT_STATUSES.INVITED,
              expiresAt,
              invitedBy: ownerObjectId,
            },
            $unset: {
              acceptedAt: 1,
              acceptedBy: 1,
              activatedAt: 1,
              activatedBy: 1,
            },
          },
          { new: true },
        ).exec()
      : await AdminAppointment.create({
          applicationId: application._id,
          vacancyId: vacancy._id,
          candidateUserId: candidate._id,
          category,
          roleId: role._id,
          email: normalizeEmail(candidate.email ?? ""),
          name: candidate.name,
          tokenHash: hashToken(token),
          status: ADMIN_APPOINTMENT_STATUSES.INVITED,
          expiresAt,
          invitedBy: ownerObjectId,
        });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw ApiError.conflict(
        "An appointment invitation already exists for this application.",
        { code: "ADMIN_APPOINTMENT_ALREADY_EXISTS" },
      );
    }
    throw error;
  }

  if (!invitation) {
    throw ApiError.conflict(
      "The appointment invitation changed while it was being created.",
      { code: "ADMIN_APPOINTMENT_CHANGED" },
    );
  }

  await createAuditLog({
    actorId: ownerId,
    actorType: "OWNER",
    actorRole: "OWNER",
    action: "INVITATION_CREATED",
    resource: "admin-appointment",
    resourceId: invitation._id.toString(),
    description: "Owner created an administrator appointment invitation.",
    metadata: {
      applicationId: application._id.toString(),
      vacancyId: vacancy._id.toString(),
      vacancyType: category,
      roleId: role._id.toString(),
      email: invitation.email,
      expiresAt: expiresAt.toISOString(),
    },
  });

  const appointmentUrl = `${env.APP_URL.replace(/\/+$/, "")}/admin-appointment/${token}`;
  try {
    await sendEmail({
      to: invitation.email,
      subject: `NOPTRIX ${category === VACANCY_TYPES.ADMINISTRATOR ? "Administrator" : "Super Administrator"} appointment`,
      text:
        `Hello ${invitation.name},\n\n` +
        `The Owner has invited you to accept an appointment at NOPTRIX.\n\n` +
        `Sign in to your existing NOPTRIX account and review the appointment here: ${appointmentUrl}\n\n` +
        `This invitation expires in ${APPOINTMENT_EXPIRY_HOURS} hours.`,
    });
  } catch (error) {
    await AdminAppointment.updateOne(
      {
        _id: invitation._id,
        status: ADMIN_APPOINTMENT_STATUSES.INVITED,
      },
      { $set: { status: ADMIN_APPOINTMENT_STATUSES.REVOKED } },
    ).exec();
    await createAuditLog({
      actorId: ownerId,
      actorType: "OWNER",
      actorRole: "OWNER",
      action: "INVITATION_REVOKED",
      resource: "admin-appointment",
      resourceId: invitation._id.toString(),
      description: "Appointment invitation revoked after delivery failure.",
      metadata: { vacancyType: category },
      success: false,
    });
    throw error;
  }

  return {
    appointmentId: invitation._id.toString(),
    applicationId: application._id.toString(),
    category,
    email: invitation.email,
    status: invitation.status,
    expiresAt,
  };
};

const findPendingAppointment = async (token: string) => {
  const appointment = await AdminAppointment.findOne({
    tokenHash: hashToken(token),
  }).exec();
  if (
    !appointment ||
    appointment.status !== ADMIN_APPOINTMENT_STATUSES.INVITED
  ) {
    throw ApiError.notFound("Appointment invitation not found.");
  }
  if (appointment.expiresAt.getTime() <= Date.now()) {
    await AdminAppointment.updateOne(
      {
        _id: appointment._id,
        status: ADMIN_APPOINTMENT_STATUSES.INVITED,
      },
      { $set: { status: ADMIN_APPOINTMENT_STATUSES.EXPIRED } },
    ).exec();
    throw ApiError.notFound("Appointment invitation not found.");
  }
  return appointment;
};

const validateAppointmentCandidate = async (
  appointment: InstanceType<typeof AdminAppointment>,
  userId: string,
  session?: import("mongoose").ClientSession,
) => {
  const userObjectId = validateObjectId(userId, "user ID");
  if (!appointment.candidateUserId.equals(userObjectId)) {
    throw ApiError.forbidden(
      "This appointment invitation is not available to the authenticated account.",
      { code: "ADMIN_APPOINTMENT_ACCOUNT_MISMATCH" },
    );
  }
  const user = await requireActiveCandidate(
    userObjectId,
    appointment.email,
    session,
  );
  const { application, vacancy, category } = await requireSelectedApplication(
    appointment.applicationId,
    session,
  );
  if (
    !appointment.vacancyId.equals(vacancy._id) ||
    appointment.category !== category ||
    !application.applicantId.equals(userObjectId)
  ) {
    throw ApiError.conflict(
      "The appointment no longer matches the selected application.",
      { code: "ADMIN_APPOINTMENT_APPLICATION_MISMATCH" },
    );
  }
  const role = await getRoleForCategory(category, session);
  if (!appointment.roleId.equals(role._id)) {
    throw ApiError.conflict(
      "The appointment role no longer matches the vacancy category.",
      { code: "ADMIN_APPOINTMENT_ROLE_MISMATCH" },
    );
  }
  return { user, application, vacancy, category };
};

export const getAdminAppointmentInvitation = async (
  token: string,
  userId: string,
) => {
  const appointment = await findPendingAppointment(token);
  const { user, vacancy, category } = await validateAppointmentCandidate(
    appointment,
    userId,
  );
  return {
    name: user.name,
    email: appointment.email,
    vacancyTitle: vacancy.title,
    category,
    expiresAt: appointment.expiresAt,
  };
};

export const acceptAdminAppointmentInvitation = async (
  token: string,
  userId: string,
) => {
  const userObjectId = validateObjectId(userId, "user ID");
  const session = await startSession();
  let acceptedId: string | undefined;

  try {
    await session.withTransaction(async () => {
      const appointment = await AdminAppointment.findOne({
        tokenHash: hashToken(token),
        status: ADMIN_APPOINTMENT_STATUSES.INVITED,
        expiresAt: { $gt: new Date() },
      })
        .session(session)
        .exec();
      if (!appointment) {
        throw ApiError.notFound("Appointment invitation not found.");
      }

      const { category } = await validateAppointmentCandidate(
        appointment,
        userObjectId.toString(),
        session,
      );
      const accepted = await AdminAppointment.findOneAndUpdate(
        {
          _id: appointment._id,
          status: ADMIN_APPOINTMENT_STATUSES.INVITED,
          expiresAt: { $gt: new Date() },
          candidateUserId: userObjectId,
        },
        {
          $set: {
            status: ADMIN_APPOINTMENT_STATUSES.ACCEPTED,
            acceptedAt: new Date(),
            acceptedBy: userObjectId,
          },
        },
        { new: true, session },
      ).exec();
      if (!accepted) {
        throw ApiError.conflict(
          "This appointment invitation has already been accepted.",
          { code: "ADMIN_APPOINTMENT_ALREADY_ACCEPTED" },
        );
      }

      acceptedId = accepted._id.toString();
      await createAuditLog(
        {
          actorId: userObjectId.toString(),
          actorType: "USER",
          action: "INVITATION_ACCEPTED",
          resource: "admin-appointment",
          resourceId: acceptedId,
          description: "Candidate accepted an administrator appointment.",
          metadata: { vacancyType: category },
        },
        session,
      );
    });
  } finally {
    await session.endSession();
  }

  if (!acceptedId) {
    throw ApiError.internal("Appointment acceptance failed.");
  }
  return { appointmentId: acceptedId, status: ADMIN_APPOINTMENT_STATUSES.ACCEPTED };
};

export const getAdminAppointmentByApplication = async (
  applicationId: string,
) => {
  const applicationObjectId = validateObjectId(
    applicationId,
    "application ID",
  );
  const appointment = await AdminAppointment.findOne({
    applicationId: applicationObjectId,
  })
    .select("-tokenHash")
    .lean()
    .exec();

  if (!appointment) {
    return null;
  }

  if (
    appointment.status === ADMIN_APPOINTMENT_STATUSES.INVITED &&
    appointment.expiresAt.getTime() <= Date.now()
  ) {
    await AdminAppointment.updateOne(
      {
        _id: appointment._id,
        status: ADMIN_APPOINTMENT_STATUSES.INVITED,
      },
      { $set: { status: ADMIN_APPOINTMENT_STATUSES.EXPIRED } },
    ).exec();
    appointment.status = ADMIN_APPOINTMENT_STATUSES.EXPIRED;
  }

  return appointment;
};

export const activateAdminAppointment = async (
  ownerId: string,
  appointmentId: string,
) => {
  const ownerObjectId = validateObjectId(ownerId, "owner ID");
  const appointmentObjectId = validateObjectId(
    appointmentId,
    "appointment ID",
  );
  const session = await startSession();
  let activated: {
    appointmentId: string;
    userId: string;
    category: AdminAppointmentCategory;
    roleId: string;
  } | undefined;

  try {
    await session.withTransaction(async () => {
      const appointment = await AdminAppointment.findOne({
        _id: appointmentObjectId,
        status: ADMIN_APPOINTMENT_STATUSES.ACCEPTED,
      })
        .session(session)
        .exec();
      if (!appointment) {
        throw ApiError.conflict(
          "Only an accepted appointment can be activated.",
          { code: "ADMIN_APPOINTMENT_NOT_ACCEPTED" },
        );
      }

      const { user, category } = await validateAppointmentCandidate(
        appointment,
        appointment.candidateUserId.toString(),
        session,
      );
      if (await Admin.exists({ userId: user._id }).session(session)) {
        throw ApiError.conflict(
          "This candidate already has an Admin account.",
          { code: "ADMIN_APPOINTMENT_ACCOUNT_EXISTS" },
        );
      }
      const role = await getRoleForCategory(category, session);
      if (!role._id.equals(appointment.roleId)) {
        throw ApiError.conflict(
          "The appointment role no longer matches the vacancy category.",
          { code: "ADMIN_APPOINTMENT_ROLE_MISMATCH" },
        );
      }

      const [admin] = await Admin.create(
        [
          {
            userId: user._id,
            roleId: role._id,
            status: ADMIN_STATUSES.ACTIVE,
          },
        ],
        { session },
      );
      const updatedAppointment = await AdminAppointment.findOneAndUpdate(
        {
          _id: appointment._id,
          status: ADMIN_APPOINTMENT_STATUSES.ACCEPTED,
        },
        {
          $set: {
            status: ADMIN_APPOINTMENT_STATUSES.ACTIVATED,
            activatedAt: new Date(),
            activatedBy: ownerObjectId,
          },
        },
        { new: true, session },
      ).exec();

      if (!updatedAppointment) {
        throw ApiError.conflict(
          "The appointment changed while it was being activated.",
          { code: "ADMIN_APPOINTMENT_CHANGED" },
        );
      }

      activated = {
        appointmentId: updatedAppointment._id.toString(),
        userId: user._id.toString(),
        category,
        roleId: role._id.toString(),
      };
      await createAuditLog(
        {
          actorId: ownerId,
          actorType: "OWNER",
          actorRole: "OWNER",
          action: "ROLE_ASSIGNED",
          resource: "admin-account",
          resourceId: admin._id.toString(),
          description: "Owner assigned the appointment's protected Admin role.",
          metadata: {
            userId: user._id.toString(),
            roleId: role._id.toString(),
            vacancyType: category,
            appointmentId: updatedAppointment._id.toString(),
          },
        },
        session,
      );
      await createAuditLog(
        {
          actorId: ownerId,
          actorType: "OWNER",
          actorRole: "OWNER",
          action: "ACTIVATED",
          resource: "admin-account",
          resourceId: admin._id.toString(),
          description: "Owner explicitly activated the appointed Admin account.",
          metadata: {
            userId: user._id.toString(),
            vacancyType: category,
            appointmentId: updatedAppointment._id.toString(),
          },
        },
        session,
      );
    });
  } catch (error) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === 11000
    ) {
      throw ApiError.conflict(
        "This candidate already has an Admin account.",
        { code: "ADMIN_APPOINTMENT_ACCOUNT_EXISTS" },
      );
    }
    throw error;
  } finally {
    await session.endSession();
  }

  if (!activated) {
    throw ApiError.internal("Admin appointment activation failed.");
  }
  return activated;
};

export const revokeAdminAppointment = async (
  ownerId: string,
  appointmentId: string,
) => {
  const ownerObjectId = validateObjectId(ownerId, "owner ID");
  const appointmentObjectId = validateObjectId(
    appointmentId,
    "appointment ID",
  );
  const appointment = await AdminAppointment.findOneAndUpdate(
    {
      _id: appointmentObjectId,
      status: {
        $in: [
          ADMIN_APPOINTMENT_STATUSES.INVITED,
          ADMIN_APPOINTMENT_STATUSES.ACCEPTED,
        ],
      },
    },
    {
      $set: {
        status: ADMIN_APPOINTMENT_STATUSES.REVOKED,
      },
    },
    { new: true },
  )
    .select("-tokenHash")
    .exec();

  if (!appointment) {
    throw ApiError.notFound("Active appointment invitation not found.");
  }

  await createAuditLog({
    actorId: ownerObjectId.toString(),
    actorType: "OWNER",
    actorRole: "OWNER",
    action: "INVITATION_REVOKED",
    resource: "admin-appointment",
    resourceId: appointment._id.toString(),
    description: "Owner revoked the administrator appointment invitation.",
    metadata: { vacancyType: appointment.category },
  });

  return appointment;
};
