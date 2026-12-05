import type { Request } from "express";

import { hasPermissionMatch } from "../../middlewares/permission.middleware";
import { ApiError } from "../../utils/ApiError";
import { VACANCY_TYPES, type VacancyType } from "./vacancy.model";

export type VacancyPermissionAction = "read" | "create" | "update" | "delete";

const ADMINISTRATOR_VACANCY_PERMISSION =
  "hr.vacancies.administrator.manage";

const isOwner = (req: Request): boolean =>
  req.adminAuth?.role?.trim().toUpperCase() === "OWNER";

const hasAdministratorVacancyPermission = (req: Request): boolean =>
  req.adminAuth?.role?.trim().toUpperCase() === "SUPER-ADMIN" &&
  req.adminAuth.permissions.some(
    (permission) =>
      permission.trim().toLowerCase() === ADMINISTRATOR_VACANCY_PERMISSION,
  );

export const getAccessibleVacancyTypes = (
  req: Request,
  action: VacancyPermissionAction,
): VacancyType[] => {
  if (isOwner(req)) {
    return Object.values(VACANCY_TYPES);
  }

  const permissions =
    action === "read"
      ? ["job_vacancies.read", "job_vacancies.manage"]
      : action === "create"
        ? ["job_vacancies.create", "job_vacancies.manage"]
        : action === "delete"
          ? ["job_vacancies.delete", "job_vacancies.manage"]
          : ["job_vacancies.update", "job_vacancies.manage"];

  const types: VacancyType[] = [];

  if (permissions.some((permission) => hasPermissionMatch(req, permission))) {
    types.push(VACANCY_TYPES.GENERAL, VACANCY_TYPES.RIDER);
  }

  if (hasAdministratorVacancyPermission(req)) {
    types.push(VACANCY_TYPES.ADMINISTRATOR);
  }

  return types;
};

export const assertVacancyTypeAccess = (
  req: Request,
  vacancyType: VacancyType | null | undefined,
  action: VacancyPermissionAction,
): void => {
  const normalizedType = vacancyType ?? VACANCY_TYPES.GENERAL;
  const accessibleTypes = getAccessibleVacancyTypes(req, action);

  if (!accessibleTypes.includes(normalizedType)) {
    throw ApiError.forbidden(
      "You do not have permission to access this vacancy category.",
      { code: "VACANCY_CATEGORY_FORBIDDEN" },
    );
  }
};

export const assertVacancyTypeQueryAccess = (
  req: Request,
  requestedType: unknown,
  action: VacancyPermissionAction,
): VacancyType[] => {
  const accessibleTypes = getAccessibleVacancyTypes(req, action);
  const vacancyType = Object.values(VACANCY_TYPES).find(
    (type) => type === requestedType,
  );

  if (requestedType !== undefined && !vacancyType) {
    throw ApiError.badRequest("Invalid vacancy type filter.");
  }

  if (vacancyType && !accessibleTypes.includes(vacancyType)) {
    throw ApiError.forbidden(
      "You do not have permission to access this vacancy category.",
      { code: "VACANCY_CATEGORY_FORBIDDEN" },
    );
  }

  if (accessibleTypes.length === 0) {
    throw ApiError.forbidden(
      "You do not have permission to access job vacancies.",
      { code: "VACANCY_PERMISSION_REQUIRED" },
    );
  }

  return accessibleTypes;
};
