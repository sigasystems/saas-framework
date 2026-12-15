"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

import { authQueryKeys } from "@better-auth-ui/core";
import {
  type OrganizationAuthClient,
  organizationQueryKeys,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useSession } from "@better-auth-ui/react";
import { useActiveOrganization } from "@better-auth-ui/react/plugins/organization";
import { type Query, type QueryClient, useQueryClient } from "@tanstack/react-query";

const ORG_TABLE_PARAM_PREFIXES = [
  "organizationMembers_",
  "organizationInvitations_",
  "organizationRoles_",
  "organizationTeams_",
] as const;

/**
 * Extract an explicit `organizationId` from a Better Auth UI TanStack query key, if present.
 */
function getQueryOrganizationId(query: Query): string | undefined {
  for (const part of query.queryKey) {
    if (
      part !== null &&
      typeof part === "object" &&
      "organizationId" in part &&
      typeof (part as { organizationId?: unknown }).organizationId === "string"
    ) {
      return (part as { organizationId: string }).organizationId;
    }
  }
  return undefined;
}

/**
 * Strip organization-specific table URL parameters (filters, sorting, pagination)
 * so filters from a previous organization do not leak into a newly selected one.
 */
export function clearOrganizationUrlFilters() {
  if (typeof window === "undefined") return;

  const url = new URL(window.location.href);
  let changed = false;

  for (const key of [...url.searchParams.keys()]) {
    if (ORG_TABLE_PARAM_PREFIXES.some((prefix) => key.startsWith(prefix))) {
      url.searchParams.delete(key);
      changed = true;
    }
  }

  if (changed) {
    window.history.replaceState(
      window.history.state,
      "",
      `${url.pathname}${url.search}${url.hash}`
    );
  }
}

function removeForeignTenantQueries(
  queryClient: QueryClient,
  userId: string | undefined,
  activeOrganizationId?: string | null
) {
  const prefixes = [
    organizationQueryKeys.members.all(userId),
    organizationQueryKeys.invitations.all(userId),
    organizationQueryKeys.roles.all(userId),
    organizationQueryKeys.permissions.all(userId),
    organizationQueryKeys.fullDetails(userId),
    organizationQueryKeys.teams.all(userId),
    organizationQueryKeys.details(userId),
  ];

  for (const prefix of prefixes) {
    queryClient.removeQueries({
      queryKey: prefix,
      predicate: (query) => {
        if (!activeOrganizationId) return true;
        const queryOrgId = getQueryOrganizationId(query);
        return queryOrgId === undefined || queryOrgId !== activeOrganizationId;
      },
    });
  }
}

/**
 * Purge previous-organization caches from TanStack Query and refresh active
 * organization/session state so no previous-tenant data lingers on switch or create.
 */
export async function resetOrganizationCaches(
  queryClient: QueryClient,
  userId: string | undefined,
  nextOrganizationId?: string | null
) {
  clearOrganizationUrlFilters();

  await queryClient.cancelQueries({ queryKey: organizationQueryKeys.all(userId) });
  removeForeignTenantQueries(queryClient, userId, nextOrganizationId);

  await Promise.all([
    queryClient.invalidateQueries({ queryKey: authQueryKeys.session }),
    queryClient.invalidateQueries({ queryKey: organizationQueryKeys.activeOrganizations(userId) }),
    queryClient.invalidateQueries({ queryKey: organizationQueryKeys.lists(userId) }),
  ]);
}

/**
 * Synchronize client caches, URL table filters, and Next.js Server Components
 * whenever the signed-in user's active organization changes.
 */
export function useOrganizationScopeSync() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { authClient } = useAuth<OrganizationAuthClient>();
  const { data: session } = useSession(authClient);
  const { data: activeOrganization, isPending } = useActiveOrganization(authClient);

  const userId = session?.user.id;
  const activeOrgId = activeOrganization?.id ?? null;
  const previousOrgIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    if (isPending) return;

    if (previousOrgIdRef.current === undefined) {
      previousOrgIdRef.current = activeOrgId;
      return;
    }

    if (previousOrgIdRef.current === activeOrgId) return;

    previousOrgIdRef.current = activeOrgId;
    clearOrganizationUrlFilters();
    removeForeignTenantQueries(queryClient, userId, activeOrgId);
    void queryClient.invalidateQueries({ queryKey: authQueryKeys.session });
    router.refresh();
  }, [activeOrgId, isPending, queryClient, router, userId]);
}
