"use client";

import { useRouter } from "next/navigation";

import type { OrganizationAuthClient } from "@better-auth-ui/core/plugins/organization";
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Organization } from "better-auth/client";
import { Settings as SettingsIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Item, ItemActions } from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";
import { resetOrganizationCaches } from "@/lib/auth/organization-scope";

import { OrganizationView } from "./organization-view";

export type OrganizationRowProps = {
  organization: Organization;
};

/**
 * Single organization row: logo and labels via `OrganizationView`, plus a Manage action.
 */
export function OrganizationRow({ organization }: OrganizationRowProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { authClient, basePaths, navigate } = useAuth<OrganizationAuthClient>();
  const { data: session } = useSession(authClient);
  const {
    localization: organizationLocalization,
    viewPaths: organizationViewPaths,
    slug,
    slugPrefix,
  } = useAuthPlugin(organizationPlugin);

  const { mutate: setActiveOrganization, isPending: setActivePending } = useMutation({
    mutationFn: async (organizationId: string) =>
      authClient.organization.setActive({
        organizationId,
        fetchOptions: { throw: true },
      }),
    onSuccess: async () => {
      await resetOrganizationCaches(queryClient, session?.user.id, organization.id);
      router.refresh();
      navigate({
        to: `${basePaths.organization}/${organizationViewPaths.organization.settings}`,
      });
    },
  });

  function manageOrganization() {
    if (slug !== undefined) {
      navigate({
        to: `${basePaths.organization}/${slugPrefix}${organization.slug}/${organizationViewPaths.organization.settings}`,
      });
    } else {
      setActiveOrganization(organization.id);
    }
  }

  return (
    <Item>
      <OrganizationView className="flex-1" organization={organization} />
      <ItemActions>
        <Button
          variant="outline"
          size="sm"
          disabled={setActivePending}
          onClick={manageOrganization}
          aria-label={organizationLocalization.manage}
        >
          {setActivePending ? <Spinner /> : <SettingsIcon />}

          {organizationLocalization.manage}
        </Button>
      </ItemActions>
    </Item>
  );
}
