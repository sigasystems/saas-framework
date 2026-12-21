"use client";

import { useMemo } from "react";

import {
  mergeOrganizationRoleLabels,
  type OrganizationAuthClient,
  organizationPlugin,
  type OrganizationRolesAuthClient,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import {
  useActiveOrganization,
  useHasPermission,
  useListRoles,
} from "@better-auth-ui/react/plugins/organization";

/**
 * Resolve the merged static + dynamic organization role label map for the active
 * or specified organization using Better Auth's `listRoles` and `hasPermission` queries.
 */
export function useOrganizationRoleLabels(organizationId?: string) {
  const { authClient } = useAuth<OrganizationAuthClient & OrganizationRolesAuthClient>();
  const { dynamicAccessControl, roles } = useAuthPlugin(organizationPlugin);
  const { data: activeOrganization } = useActiveOrganization(authClient, {
    enabled: !organizationId,
  });
  const resolvedOrganizationId = organizationId ?? activeOrganization?.id;

  const canReadRoles = useHasPermission(authClient, {
    organizationId: resolvedOrganizationId,
    permissions: { ac: ["read"] },
    enabled: dynamicAccessControl?.enabled === true && Boolean(resolvedOrganizationId),
  });

  const dynamicRoles = useListRoles(authClient, {
    query: { organizationId: resolvedOrganizationId },
    enabled:
      dynamicAccessControl?.enabled === true &&
      Boolean(resolvedOrganizationId) &&
      canReadRoles.data?.success === true,
  });

  return useMemo(
    () => mergeOrganizationRoleLabels(roles, dynamicRoles.data),
    [dynamicRoles.data, roles]
  );
}
