import { Router } from "express";

import {
  adminAuth,
  adminSecretVerified,
} from "../../middlewares/adminAuth.middleware";

import { loadAuthenticatedPermissions } from "../../middlewares/permission.middleware";

import { validate } from "../../middlewares/validation.middleware";

import {
  createVacancyController,
  getVacancyController,
  getVacancyBySlugController,
  getVacanciesController,
  getPublicVacanciesController,
  updateVacancyController,
  updateVacancyStatusController,
  publishVacancyController,
  pauseVacancyController,
  closeVacancyController,
  deleteVacancyController,
} from "./vacancy.controller";

import {
  createVacancySchema,
  updateVacancySchema,
  vacancyIdParamSchema,
  updateVacancyStatusSchema,
  vacancyQuerySchema,
} from "./vacancy.validator";

const router = Router();

/*
|--------------------------------------------------------------------------
| PUBLIC
|--------------------------------------------------------------------------
*/

router.get(
  "/public",
  validate(vacancyQuerySchema, "query"),
  getPublicVacanciesController,
);

router.get("/public/:slug", getVacancyBySlugController);

/*
|--------------------------------------------------------------------------
| ADMIN / OWNER MANAGEMENT AUTH
|--------------------------------------------------------------------------
*/

const managementAuth = [
  adminAuth,
  adminSecretVerified,
  loadAuthenticatedPermissions,
];

/*
|--------------------------------------------------------------------------
| CREATE
|--------------------------------------------------------------------------
*/

router.post(
  "/",
  ...managementAuth,
  validate(createVacancySchema, "body"),
  createVacancyController,
);

/*
|--------------------------------------------------------------------------
| LIST
|--------------------------------------------------------------------------
*/

router.get(
  "/",
  ...managementAuth,
  validate(vacancyQuerySchema, "query"),
  getVacanciesController,
);

/*
|--------------------------------------------------------------------------
| STATUS
|--------------------------------------------------------------------------
*/

router.patch(
  "/:vacancyId/status",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  validate(updateVacancyStatusSchema, "body"),
  updateVacancyStatusController,
);

/*
|--------------------------------------------------------------------------
| PUBLISH
|--------------------------------------------------------------------------
*/

router.post(
  "/:vacancyId/publish",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  publishVacancyController,
);

/*
|--------------------------------------------------------------------------
| PAUSE
|--------------------------------------------------------------------------
*/

router.post(
  "/:vacancyId/pause",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  pauseVacancyController,
);

/*
|--------------------------------------------------------------------------
| CLOSE
|--------------------------------------------------------------------------
*/

router.post(
  "/:vacancyId/close",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  closeVacancyController,
);

/*
|--------------------------------------------------------------------------
| DELETE
|--------------------------------------------------------------------------
*/

router.delete(
  "/:vacancyId",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  deleteVacancyController,
);

/*
|--------------------------------------------------------------------------
| UPDATE
|--------------------------------------------------------------------------
*/

router.patch(
  "/:vacancyId",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  validate(updateVacancySchema, "body"),
  updateVacancyController,
);

/*
|--------------------------------------------------------------------------
| GET BY ID
|--------------------------------------------------------------------------
*/

router.get(
  "/:vacancyId",
  ...managementAuth,
  validate(vacancyIdParamSchema, "params"),
  getVacancyController,
);

export default router;
