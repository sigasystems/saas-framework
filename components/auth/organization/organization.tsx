"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import {
  memberRoleLabels,
  type OrganizationAuthClient,
  type OrganizationView,
} from "@better-auth-ui/core/plugins/organization";
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthenticate, useAuthPlugin } from "@better-auth-ui/react";
import {
  useActiveMemberRole,
  useActiveOrganization,
  useHasPermission,
} from "@better-auth-ui/react/plugins/organization";
import { cn } from "cn";
import {
  Settings as SettingsIcon,
  ShieldCheck as RolesIcon,
  User2 as UserIcon,
  UsersRound as TeamsIcon,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

import { OrganizationLogo } from "./organization-logo";
import { OrganizationPeople } from "./organization-people";
import { OrganizationRoles } from "./organization-roles";
import { OrganizationSettings } from "./organization-settings";
import { OrganizationTeams } from "./organization-teams";
import { useOrganizationRoleLabels } from "./use-organization-role-labels";

export type OrganizationProps = {
  className?: string;
  hideNav?: boolean;
  path?: string;
  /** @remarks `OrganizationView` */
  view?: OrganizationView | (string & Record<never, never>);
};

/**
 * Organization management shell: tabs for profile / danger zone and for
 * people (members / invitations). Path segments come from
 * `useAuthPlugin(organizationPlugin).viewPaths.organization`.
 */
export function Organization({ className, hideNav, path, view }: OrganizationProps) {
  if (!view && !path) {
    throw new Error("[Better Auth UI] Either `view` or `path` must be provided");
  }

  const { authClient, basePaths, localization, navigate, plugins } =
    useAuth<OrganizationAuthClient>();
  useAuthenticate(authClient);

  const {
    localization: organizationLocalization,
    viewPaths: organizationViewPaths,
    slug,
    slugPrefix,
    teams,
    dynamicAccessControl,
  } = useAuthPlugin(organizationPlugin);

  const { data: activeOrganization, isPending } = useActiveOrganization(authClient);
  const { data: activeMemberRole } = useActiveMemberRole(authClient, {
    query: { organizationId: activeOrganization?.id },
    enabled: Boolean(activeOrganization?.id),
  });
  const roleLabels = useOrganizationRoleLabels(activeOrganization?.id);
  const currentRoleLabels = activeMemberRole?.role
    ? memberRoleLabels(activeMemberRole.role, roleLabels)
    : [];
  const extensionTabs = useMemo(
    () => plugins.flatMap((plugin) => plugin.organizationTabs ?? []),
    [plugins]
  );
  const rolesEnabled = dynamicAccessControl?.enabled === true;
  const canReadRoles = useHasPermission(authClient, {
    organizationId: activeOrganization?.id,
    permissions: { ac: ["read"] },
    enabled: rolesEnabled && Boolean(activeOrganization?.id),
  });

  useEffect(() => {
    if (!isPending && !activeOrganization) {
      navigate({
        to: `${basePaths.settings}/${organizationViewPaths.settings.organizations}`,
        replace: true,
      });
    }
  }, [
    basePaths.settings,
    isPending,
    navigate,
    organizationViewPaths.settings.organizations,
    activeOrganization,
  ]);

  const currentView = useMemo(() => {
    if (view) return view === "roles" && !rolesEnabled ? undefined : view;

    const match = [
      ...Object.entries(organizationViewPaths.organization).filter(
        ([name]) => rolesEnabled || name !== "roles"
      ),
      ...extensionTabs.map((tab) => [tab.id, tab.path] as const),
    ].find(([, segment]) => segment === path);

    return match?.[0];
  }, [extensionTabs, view, path, organizationViewPaths.organization, rolesEnabled]);

  useEffect(() => {
    if (
      currentView === "roles" &&
      activeOrganization &&
      !canReadRoles.isPending &&
      !canReadRoles.data?.success
    ) {
      navigate({
        to: slug
          ? `${basePaths.organization}/${slugPrefix}${slug}/${organizationViewPaths.organization.settings}`
          : `${basePaths.organization}/${organizationViewPaths.organization.settings}`,
        replace: true,
      });
    }
  }, [
    activeOrganization,
    basePaths.organization,
    canReadRoles.data?.success,
    canReadRoles.isPending,
    currentView,
    navigate,
    organizationViewPaths.organization.settings,
    slug,
    slugPrefix,
  ]);

  if (!currentView) {
    const validPaths = Object.entries(organizationViewPaths.organization)
      .filter(([name]) => rolesEnabled || name !== "roles")
      .map(([, segment]) => segment)
      .join(", ");
    throw new Error(
      `[Better Auth UI] Unknown organization path "${path}". Valid paths are: ${validPaths}`
    );
  }

  const selectedView =
    currentView === "roles" && !canReadRoles.isPending && !canReadRoles.data?.success
      ? "settings"
      : currentView;

  const [visitedViews, setVisitedViews] = useState<Set<string>>(() => new Set([selectedView]));

  const isTabMounted = (tab: string) => tab === selectedView || visitedViews.has(tab);

  const switchTab = useCallback((nextView: string, targetPath: string) => {
    setVisitedViews((prev) => {
      if (prev.has(nextView)) return prev;
      const next = new Set(prev);
      next.add(nextView);
      return next;
    });
    if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
  }, []);

  if (isPending) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Spinner className="size-6" />
      </div>
    );
  }

  if (!activeOrganization) {
    return null;
  }

  const orgPath = (segment: string) =>
    slug
      ? `${basePaths.organization}/${slugPrefix}${slug}/${segment}`
      : `${basePaths.organization}/${segment}`;

  return (
    <div className={cn("flex w-full flex-col gap-4 md:gap-6", className)}>
      <div className="border-border bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <OrganizationLogo organization={activeOrganization} size="md" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{activeOrganization.name}</p>
            <p className="text-muted-foreground truncate font-mono text-xs">
              {slugPrefix}
              {activeOrganization.slug}
            </p>
          </div>
        </div>
        {currentRoleLabels.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-muted-foreground text-xs">{organizationLocalization.role}:</span>
            {currentRoleLabels.map((role) => (
              <Badge key={role} variant="secondary" className="capitalize">
                {role}
              </Badge>
            ))}
          </div>
        )}
      </div>

      <Tabs value={selectedView} className="w-full gap-4 md:gap-6">
        <div className={cn(hideNav && "hidden")}>
          <TabsList aria-label={localization.settings.settings}>
            <TabsTrigger
              value="settings"
              className="gap-1"
              onClick={() => {
                switchTab("settings", orgPath(organizationViewPaths.organization.settings));
              }}
            >
              <SettingsIcon className="text-muted-foreground" />

              {localization.settings.settings}
            </TabsTrigger>

            {teams && (
              <TabsTrigger
                value="teams"
                className="gap-1"
                onClick={() => {
                  switchTab("teams", orgPath(organizationViewPaths.organization.teams));
                }}
              >
                <TeamsIcon className="text-muted-foreground" />
                {organizationLocalization.teams}
              </TabsTrigger>
            )}

            {rolesEnabled && (
              <TabsTrigger
                disabled={canReadRoles.isPending || !canReadRoles.data?.success}
                value="roles"
                className="gap-1"
                onClick={() => {
                  switchTab("roles", orgPath(organizationViewPaths.organization.roles));
                }}
              >
                <RolesIcon className="text-muted-foreground" />
                {organizationLocalization.roles}
              </TabsTrigger>
            )}

            {extensionTabs.map((tab) => (
              <TabsTrigger
                key={tab.id}
                value={tab.id}
                onClick={() => {
                  switchTab(tab.id, orgPath(tab.path));
                }}
              >
                {tab.label}
              </TabsTrigger>
            ))}

            <TabsTrigger
              value="people"
              className="gap-1"
              onClick={() => {
                switchTab("people", orgPath(organizationViewPaths.organization.people));
              }}
            >
              <UserIcon className="text-muted-foreground" />

              {organizationLocalization.people}
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="settings" tabIndex={-1} keepMounted>
          {isTabMounted("settings") ? (
            <OrganizationSettings
              key={activeOrganization.id}
              organizationId={activeOrganization.id}
              organizationSlug={activeOrganization.slug}
            />
          ) : null}
        </TabsContent>

        <TabsContent value="people" tabIndex={-1} keepMounted>
          {isTabMounted("people") ? <OrganizationPeople key={activeOrganization.id} /> : null}
        </TabsContent>

        {teams && (
          <TabsContent value="teams" tabIndex={-1} keepMounted>
            {isTabMounted("teams") ? <OrganizationTeams key={activeOrganization.id} /> : null}
          </TabsContent>
        )}

        {rolesEnabled && (
          <TabsContent value="roles" tabIndex={-1} keepMounted>
            {isTabMounted("roles") && canReadRoles.data?.success ? (
              <OrganizationRoles
                key={activeOrganization.id}
                organizationId={activeOrganization.id}
              />
            ) : null}
          </TabsContent>
        )}

        {extensionTabs.map((tab) => {
          const Extension = tab.component;
          return (
            <TabsContent key={tab.id} value={tab.id} tabIndex={-1} keepMounted>
              {isTabMounted(tab.id) ? (
                <Extension
                  key={`${activeOrganization.id}-${tab.id}`}
                  organizationId={activeOrganization.id}
                  organizationSlug={activeOrganization.slug}
                />
              ) : null}
            </TabsContent>
          );
        })}
      </Tabs>
    </div>
  );
}
