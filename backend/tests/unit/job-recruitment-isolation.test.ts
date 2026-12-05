import type { Request } from "express";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  assertVacancyTypeAccess,
  assertVacancyTypeQueryAccess,
  getAccessibleVacancyTypes,
} from "../../src/modules/job-vacancies/vacancy.authorization";
import {
  VACANCY_TYPES,
  type VacancyType,
} from "../../src/modules/job-vacancies/vacancy.model";
import { createJobApplicationSchema } from "../../src/modules/job-applications/application.validator";
import {
  createRestrictedApplicationInvitationSchema,
  submitRestrictedApplicationSchema,
} from "../../src/modules/restricted-application-invitations/restricted-application-invitation.validator";
import {
  getPublicVacancies,
  getVacancyBySlug,
} from "../../src/modules/job-vacancies/vacancy.service";
import { Vacancy } from "../../src/modules/job-vacancies/vacancy.model";

afterEach(() => {
  vi.restoreAllMocks();
});

const makeRequest = (
  role: string,
  permissions: string[] = [],
): Request =>
  ({
    adminAuth: {
      adminId: "000000000000000000000001",
      role,
      permissions,
      secretVerified: true,
      claims: {},
    },
    permissions,
  }) as Request;

describe("recruitment vacancy authorization", () => {
  it("limits the exact Super Administrator vacancy permission to Administrator vacancies", () => {
    const request = makeRequest("SUPER-ADMIN", [
      "hr.vacancies.administrator.manage",
    ]);

    expect(getAccessibleVacancyTypes(request, "create")).toEqual([
      VACANCY_TYPES.ADMINISTRATOR,
    ]);
    expect(() =>
      assertVacancyTypeAccess(
        request,
        VACANCY_TYPES.SUPER_ADMINISTRATOR,
        "create",
      ),
    ).toThrow();
    expect(() =>
      assertVacancyTypeQueryAccess(
        request,
        VACANCY_TYPES.SUPER_ADMINISTRATOR,
        "read",
      ),
    ).toThrow();
  });

  it("does not grant Administrator management to ordinary Admins or by role name alone", () => {
    const ordinaryAdmin = makeRequest("ADMIN", [
      "hr.vacancies.administrator.manage",
      "job_vacancies.manage",
    ]);
    const superAdminWithoutGrant = makeRequest("SUPER-ADMIN", [
      "job_vacancies.manage",
    ]);

    for (const request of [ordinaryAdmin, superAdminWithoutGrant]) {
      expect(getAccessibleVacancyTypes(request, "update")).toEqual([
        VACANCY_TYPES.GENERAL,
        VACANCY_TYPES.RIDER,
      ]);
      expect(() =>
        assertVacancyTypeAccess(
          request,
          VACANCY_TYPES.ADMINISTRATOR,
          "update",
        ),
      ).toThrow();
    }
  });

  it("preserves Owner access and legacy GENERAL vacancies", () => {
    const owner = makeRequest("OWNER");
    const manager = makeRequest("ADMIN", ["job_vacancies.manage"]);

    expect(getAccessibleVacancyTypes(owner, "delete")).toEqual(
      Object.values(VACANCY_TYPES),
    );
    expect(() =>
      assertVacancyTypeAccess(manager, undefined, "read"),
    ).not.toThrow();
  });
});

describe("application category input isolation", () => {
  const validApplication = {
    vacancyId: "000000000000000000000001",
    name: "Candidate Name",
    email: "candidate@example.com",
  };

  it("derives application category from the selected vacancy, not request fields", () => {
    expect(
      createJobApplicationSchema.safeParse({
        ...validApplication,
        vacancyType: "ADMINISTRATOR" satisfies VacancyType,
      }).success,
    ).toBe(false);
    expect(
      createJobApplicationSchema.safeParse(validApplication).success,
    ).toBe(true);
  });

  it("keeps private invitation input bound to vacancy and candidate email", () => {
    const validInvitation = {
      vacancyId: "000000000000000000000001",
      email: "candidate@example.com",
    };
    expect(
      createRestrictedApplicationInvitationSchema.safeParse(
        validInvitation,
      ).success,
    ).toBe(true);
    expect(
      createRestrictedApplicationInvitationSchema.safeParse({
        ...validInvitation,
        category: "SUPER_ADMINISTRATOR",
      }).success,
    ).toBe(false);
    expect(
      submitRestrictedApplicationSchema.safeParse({
        phone: "123456789",
        applicantId: "000000000000000000000001",
        vacancyType: "ADMINISTRATOR",
      }).success,
    ).toBe(false);
  });
});

describe("public vacancy visibility", () => {
  it("limits the public listing to GENERAL and RIDER vacancies", async () => {
    let capturedFilter: unknown;
    const query = {
      select() {
        return this;
      },
      sort() {
        return this;
      },
      skip() {
        return this;
      },
      limit() {
        return this;
      },
      async lean() {
        return [];
      },
    };

    vi.spyOn(Vacancy, "find").mockImplementation((filter) => {
      capturedFilter = filter;
      return query as never;
    });
    vi.spyOn(Vacancy, "countDocuments").mockReturnValue(0 as never);

    await getPublicVacancies({});

    expect(capturedFilter).toMatchObject({
      status: "OPEN",
      $and: expect.arrayContaining([
        {
          vacancyType: {
            $in: ["GENERAL", "RIDER", null],
          },
        },
      ]),
    });
  });

  it("does not resolve restricted vacancy slugs through the public endpoint", async () => {
    let capturedFilter: unknown;
    vi.spyOn(Vacancy, "findOne").mockImplementation((filter) => {
      capturedFilter = filter;
      return {
        lean: async () => null,
      } as never;
    });

    await expect(getVacancyBySlug("private-admin-role")).rejects.toThrow();
    expect(capturedFilter).toMatchObject({
      status: "OPEN",
      vacancyType: {
        $in: ["GENERAL", "RIDER", null],
      },
    });
  });
});
