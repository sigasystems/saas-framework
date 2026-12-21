"use client";

import { type ComponentProps, type ReactElement, useState } from "react";
import { useRouter } from "next/navigation";

import type { OrganizationAuthClient } from "@better-auth-ui/core/plugins/organization";
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import {
  useActiveOrganization,
  useListOrganizations,
} from "@better-auth-ui/react/plugins/organization";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { Organization } from "better-auth/client";
import { cn } from "cn";
import { ChevronsUpDown, PlusCircle, Settings as SettingsIcon } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { resetOrganizationCaches } from "@/lib/auth/organization-scope";

import { UserView } from "../user/user-view";
import { CreateOrganizationDialog } from "./create-organization-dialog";
import { OrganizationView } from "./organization-view";

/** Props for the `OrganizationSwitcher` component. */
export type OrganizationSwitcherProps = {
  className?: string;
  align?: "center" | "end" | "start";
  side?: "top" | "right" | "bottom" | "left";
  sideOffset?: number;
  trigger?: ReactElement<ComponentProps<typeof DropdownMenuTrigger>>;
  hideCreate?: boolean;
  hidePersonal?: boolean;
  hideSettings?: boolean;
  hideSlug?: boolean;
  setActive?: (organization: Organization | null) => void;
};

/**
 * Renders an organizations dropdown with a trigger button,
 * header summary, and a menu of organizations to switch to.
 */
export function OrganizationSwitcher({
  className,
  align,
  side,
  sideOffset,
  hideCreate,
  hidePersonal,
  hideSettings,
  hideSlug: hideSlugProp,
  setActive,
  trigger,
}: OrganizationSwitcherProps) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { authClient, navigate, basePaths, localization, viewPaths, Link } =
    useAuth<OrganizationAuthClient>();
  const { data: session, isPending: sessionPending } = useSession(authClient);
  const {
    localization: organizationLocalization,
    viewPaths: organizationViewPaths,
    slug,
    slugPrefix,
    hideSlug: pluginHideSlug,
  } = useAuthPlugin(organizationPlugin);
  const hideSlug = hideSlugProp ?? pluginHideSlug ?? true;

  const { data: activeOrganization, isPending: activeOrganizationPending } =
    useActiveOrganization(authClient);

  const { data: organizations, isPending: organizationsPending } = useListOrganizations(authClient);

  const { mutate: setActiveOrganization, isPending: isSwitchingOrganization } = useMutation({
    mutationFn: async (organizationId: string | null) =>
      authClient.organization.setActive({
        organizationId,
        fetchOptions: { throw: true },
      }),
    onSuccess: async (_data, organizationId) => {
      await resetOrganizationCaches(queryClient, session?.user.id, organizationId);
      router.refresh();
    },
  });

  const isPending =
    sessionPending ||
    isSwitchingOrganization ||
    (!!session && (organizationsPending || activeOrganizationPending));

  const [createOpen, setCreateOpen] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);

  const otherOrganizations =
    organizations?.filter((organization) => organization.id !== activeOrganization?.id) ?? [];

  const hasOtherEntries = otherOrganizations.length > 0 || (!!activeOrganization && !hidePersonal);

  function handleSetActive(organization: Organization | null) {
    setDropdownOpen(false);

    if (setActive) {
      setActive(organization);
    } else if (slug !== undefined) {
      navigate({
        to: organization
          ? `${basePaths.organization}/${slugPrefix}${organization.slug}/${organizationViewPaths.organization.settings}`
          : `${basePaths.settings}/${viewPaths.settings.account}`,
      });
    } else {
      setActiveOrganization(organization?.id ?? null);
    }
  }

  return (
    <>
      <DropdownMenu open={dropdownOpen} onOpenChange={setDropdownOpen}>
        {trigger ?? (
          <DropdownMenuTrigger
            className={cn(buttonVariants({ variant: "ghost" }), "h-auto p-2 text-left", className)}
            disabled={!session || isPending}
          >
            {isPending ? (
              <OrganizationView isPending hideRole hideSlug={hideSlug} />
            ) : activeOrganization ? (
              <OrganizationView hideRole hideSlug={hideSlug} />
            ) : session && !hidePersonal ? (
              <UserView hideSubtitle={hideSlug} />
            ) : (
              <OrganizationView
                hideRole
                hideSlug={hideSlug}
                organization={{ name: organizationLocalization.organization }}
              />
            )}

            <ChevronsUpDown className="text-muted-foreground size-4 shrink-0" />
          </DropdownMenuTrigger>
        )}

        <DropdownMenuContent
          align={align}
          side={side}
          sideOffset={sideOffset}
          className="max-w-svw min-w-64"
        >
          {activeOrganization ? (
            <div className="flex items-center justify-between gap-4 p-2">
              <OrganizationView hideRole hideSlug={hideSlug} organization={activeOrganization} />

              {!hideSettings && (
                <Link
                  href={
                    slug
                      ? `${basePaths.organization}/${slugPrefix}${slug}/${organizationViewPaths.organization.settings}`
                      : `${basePaths.organization}/${organizationViewPaths.organization.settings}`
                  }
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <SettingsIcon className="text-muted-foreground" />

                  {organizationLocalization.manage}
                </Link>
              )}
            </div>
          ) : !isPending && session?.user && !hidePersonal ? (
            <div className="flex items-center justify-between gap-4 p-2">
              <UserView hideSubtitle={hideSlug} />

              {!hideSettings && (
                <Link
                  href={`${basePaths.settings}/${viewPaths.settings.account}`}
                  className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
                >
                  <SettingsIcon className="text-muted-foreground" />

                  {localization.settings.settings}
                </Link>
              )}
            </div>
          ) : null}

          <DropdownMenuSeparator />

          {!!activeOrganization && !hidePersonal && (
            <DropdownMenuItem
              onClick={() => {
                handleSetActive(null);
              }}
            >
              <UserView hideSubtitle={hideSlug} />
            </DropdownMenuItem>
          )}

          {otherOrganizations.map((organization) => (
            <DropdownMenuItem
              key={organization.id}
              onClick={() => {
                handleSetActive(organization);
              }}
            >
              <OrganizationView hideRole hideSlug={hideSlug} organization={organization} />
            </DropdownMenuItem>
          ))}

          {!hideCreate && (
            <>
              {hasOtherEntries && <DropdownMenuSeparator />}

              <DropdownMenuItem
                onClick={() => {
                  setDropdownOpen(false);
                  setCreateOpen(true);
                }}
              >
                <PlusCircle className="text-muted-foreground" />

                {organizationLocalization.createOrganization}
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <CreateOrganizationDialog
        hideSlug={hideSlug}
        open={createOpen}
        onOpenChange={setCreateOpen}
      />
    </>
  );
}
