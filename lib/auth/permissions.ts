import { createAccessControl } from "better-auth/plugins/access";
import { defaultStatements } from "better-auth/plugins/organization/access";

/**
 * Shared Better Auth access-control instance for organization dynamic roles.
 */
export const ac = createAccessControl(defaultStatements);
