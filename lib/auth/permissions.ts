import type { OrganizationPermissionRegistry } from "@better-auth-ui/core/plugins/organization";
import { createAccessControl } from "better-auth/plugins/access";
import {
  adminAc,
  defaultStatements,
  memberAc,
  ownerAc,
} from "better-auth/plugins/organization/access";

/**
 * Shared Better Auth access-control statement for organizations.
 *
 * Add domain-specific resources and actions here (for example `project: ["create", "update"]`)
 * so both Better Auth server enforcement and the client permission editor stay in sync.
 */
export const statement = {
  ...defaultStatements,
} as const;

export const ac = createAccessControl(statement);

export const roles = {
  owner: ownerAc,
  admin: adminAc,
  member: memberAc,
};

export type OrganizationPermissions = {
  [K in keyof typeof statement]?: (typeof statement)[K][number][];
};

/** Built-in system role keys managed by Better Auth that cannot be overwritten or deleted. */
export const RESERVED_ROLE_NAMES = new Set<string>(Object.keys(roles));

/**
 * Permission matrix labels rendered by the Better Auth UI role editor.
 * Keep keys aligned with `statement`.
 */
export const organizationPermissionRegistry: OrganizationPermissionRegistry = {
  organization: {
    label: "Organization",
    actions: {
      update: "Update organization settings",
      delete: "Delete organization",
    },
  },
  member: {
    label: "Members",
    actions: {
      create: "Add members",
      update: "Update member roles",
      delete: "Remove members",
    },
  },
  invitation: {
    label: "Invitations",
    actions: {
      create: "Send invitations",
      cancel: "Cancel invitations",
    },
  },
  ac: {
    label: "Roles & Permissions",
    actions: {
      read: "View roles",
      create: "Create roles",
      update: "Edit roles",
      delete: "Delete roles",
    },
  },
};
