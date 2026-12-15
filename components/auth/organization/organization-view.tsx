"use client";

import type { ComponentProps } from "react";

import {
  memberRoleLabels,
  type OrganizationAuthClient,
  organizationPlugin,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import {
  useActiveOrganization,
  useListOrganizationMembers,
} from "@better-auth-ui/react/plugins/organization";
import type { Organization } from "better-auth/client";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";

import { OrganizationLogo, type OrganizationLogoSize } from "./organization-logo";
import { OrganizationViewSkeleton } from "./organization-view-skeleton";
import { useOrganizationRoleLabels } from "./use-organization-role-labels";

export type OrganizationViewProps = {
  className?: string;
  isPending?: boolean;
  size?: OrganizationLogoSize;
  hideRole?: boolean;
  hideSlug?: boolean;
  organization?: Partial<Organization>;
};

/**
 * Compact organization row: logo, primary name, secondary slug — analogous to `UserView`.
 */
export function OrganizationView({
  className,
  isPending,
  size = "md",
  hideSlug: hideSlugProp,
  hideRole,
  organization,
  ...props
}: OrganizationViewProps & ComponentProps<"div">) {
  const { authClient } = useAuth<OrganizationAuthClient>();
  const { slugPrefix, hideSlug: pluginHideSlug } = useAuthPlugin(organizationPlugin);
  const hideSlug = hideSlugProp ?? pluginHideSlug ?? false;

  const { data: session } = useSession(authClient);

  const { data: activeOrganization, isPending: activeOrganizationPending } = useActiveOrganization(
    authClient,
    {
      enabled: !organization && !isPending,
    }
  );

  const resolvedOrganization = organization ?? activeOrganization;
  const mergedRoles = useOrganizationRoleLabels(resolvedOrganization?.id);

  const { data: membersList, isPending: membersPending } = useListOrganizationMembers(authClient, {
    query: {
      organizationId: resolvedOrganization?.id,
    },
    enabled: !!resolvedOrganization?.id && !hideRole,
  });

  const membership = membersList?.members.find((member) => member.userId === session?.user.id);

  if (
    isPending ||
    (!organization && activeOrganizationPending) ||
    (!hideRole && !!resolvedOrganization?.id && membersPending)
  ) {
    return (
      <OrganizationViewSkeleton className={className} hideSlug={hideSlug} size={size} {...props} />
    );
  }

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)} {...props}>
      <OrganizationLogo
        organization={resolvedOrganization}
        className={size === "sm" ? "size-5" : undefined}
        size={size === "lg" ? "md" : "sm"}
      />

      <div className="flex min-w-0 flex-col">
        <div className="flex min-w-0 items-center gap-2">
          <p className="text-foreground truncate text-sm/tight font-medium">
            {resolvedOrganization?.name}
          </p>

          {!hideRole && !!membership && (
            <Badge variant="secondary" className="-my-0.5 shrink-0">
              {memberRoleLabels(membership.role, mergedRoles).join(", ")}
            </Badge>
          )}
        </div>

        {!hideSlug && !!resolvedOrganization?.slug && (
          <p className="text-muted-foreground truncate overflow-x-hidden font-mono text-xs/tight">
            {slugPrefix}
            {resolvedOrganization.slug}
          </p>
        )}
      </div>
    </div>
  );
}
