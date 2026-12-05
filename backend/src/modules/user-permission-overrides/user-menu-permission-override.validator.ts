import { z } from "zod";

export const managedUserTypeSchema = z.enum(["ADMIN", "EMPLOYEE"]);

export const userMenuPermissionParamsSchema = z.object({
  userType: managedUserTypeSchema,
  targetId: z.string().trim().regex(/^[a-f\d]{24}$/i, "Invalid account ID."),
});

export const replaceUserMenuPermissionsSchema = z.object({
  overrides: z
    .array(
      z.object({
        menuId: z
          .string()
          .trim()
          .toLowerCase()
          .min(2)
          .max(100)
          .regex(/^[a-z0-9][a-z0-9-]*$/),
        permissionKey: z
          .string()
          .trim()
          .toLowerCase()
          .min(4)
          .max(200)
          .optional(),
        effect: z.enum(["ALLOW", "DENY", "INHERIT"]),
      }),
    )
    .max(300),
});

export type ManagedUserType = z.infer<typeof managedUserTypeSchema>;
export type ReplaceUserMenuPermissionsInput = z.infer<
  typeof replaceUserMenuPermissionsSchema
>;
