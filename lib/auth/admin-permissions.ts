import { createAccessControl } from "better-auth/plugins/access";
import { adminAc, defaultStatements, userAc } from "better-auth/plugins/admin/access";

/**
 * Shared Better Auth platform access-control statements for the `admin` plugin.
 */
export const adminStatements = {
  ...defaultStatements,
  organization: ["list", "create", "update", "delete"],
} as const;

export const adminAccessControl = createAccessControl(adminStatements);

export const adminRoles = {
  superadmin: adminAccessControl.newRole({
    ...adminAc.statements,
    user: [...adminAc.statements.user, "impersonate-admins"],
    organization: ["list", "create", "update", "delete"],
  }),
  admin: adminAccessControl.newRole({
    ...adminAc.statements,
    organization: ["list", "create", "update"],
  }),
  user: userAc,
};

export type AdminPermissions = {
  [K in keyof typeof adminStatements]?: (typeof adminStatements)[K][number][];
};

export const ADMIN_ROLE_KEYS = ["superadmin", "admin"] as const;

export const PLATFORM_ROLE_OPTIONS = ["user", "admin", "superadmin"] as const;

export type PlatformRole = (typeof PLATFORM_ROLE_OPTIONS)[number];

export const PLATFORM_ROLE_LABELS: Record<PlatformRole, string> = {
  user: "User",
  admin: "Admin",
  superadmin: "Super Admin",
};
