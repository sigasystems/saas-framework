"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  hasPermissionOptions,
  memberRoleLabels,
  type OrganizationAuthClient,
  organizationPlugin,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession, useSignOut } from "@better-auth-ui/react";
import {
  useActiveMemberRole,
  useActiveOrganization,
  useHasPermission,
  useListOrganizationMembers,
} from "@better-auth-ui/react/plugins/organization";
import { useQueries } from "@tanstack/react-query";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  KeyRound,
  LogOut,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import { useOrganizationRoleLabels } from "@/components/auth/organization/use-organization-role-labels";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { useDialog } from "@/hooks/use-dialog";

export function DashboardClient() {
  const router = useRouter();
  const {
    authClient,
    basePaths,
    localization: authLocalization,
    viewPaths,
  } = useAuth<OrganizationAuthClient>();
  const {
    dynamicAccessControl,
    localization: organizationLocalization,
    viewPaths: organizationViewPaths,
  } = useAuthPlugin(organizationPlugin);
  const { data: session, isPending: isSessionPending } = useSession(authClient);
  const { data: activeOrganization } = useActiveOrganization(authClient);
  const activeOrgId = activeOrganization?.id;
  const userId = session?.user.id;

  const { data: activeMemberRole } = useActiveMemberRole(authClient, {
    query: { organizationId: activeOrgId },
    enabled: Boolean(activeOrgId),
  });
  const { data: membersData } = useListOrganizationMembers(authClient, {
    query: { organizationId: activeOrgId, limit: 1 },
    enabled: Boolean(activeOrgId),
  });
  const roleLabels = useOrganizationRoleLabels(activeOrgId);

  const canReadRoles = useHasPermission(authClient, {
    organizationId: activeOrgId,
    permissions: { ac: ["read"] },
    enabled: dynamicAccessControl?.enabled === true && Boolean(activeOrgId),
  });

  const permissionEntries = useMemo(() => {
    const registry = dynamicAccessControl?.permissions ?? {};
    return Object.entries(registry).flatMap(([resource, definition]) =>
      Object.entries(definition.actions).map(([action, label]) => ({
        key: `${resource}:${action}`,
        resource,
        action,
        label,
      }))
    );
  }, [dynamicAccessControl?.permissions]);

  const permissionChecks = useQueries({
    queries: permissionEntries.map((entry) => ({
      ...hasPermissionOptions(authClient, userId, {
        organizationId: activeOrgId,
        permissions: { [entry.resource]: [entry.action] },
      }),
      enabled: Boolean(userId && activeOrgId),
    })),
  });

  const { confirm } = useDialog();

  const { mutateAsync: signOut, isPending: isSigningOut } = useSignOut(authClient, {
    onSuccess: () => {
      router.replace(`/${viewPaths.auth.signIn}`);
      router.refresh();
    },
  });

  if (!session?.user) {
    if (isSessionPending) {
      return (
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      );
    }

    return null;
  }

  const { name, email, emailVerified } = session.user;
  const displayName = name?.trim() || email;
  const memberRoles = activeMemberRole?.role
    ? memberRoleLabels(activeMemberRole.role, roleLabels)
    : [];
  const memberCount = membersData?.total ?? membersData?.members.length;

  const grantedCapabilities = activeOrganization
    ? permissionEntries.filter((_, index) => permissionChecks[index]?.data?.success === true)
    : [];

  const orgPeopleHref = `${basePaths.organization}/${organizationViewPaths.organization.people}`;
  const orgRolesHref = `${basePaths.organization}/${organizationViewPaths.organization.roles}`;
  const orgSettingsHref = `${basePaths.organization}/${organizationViewPaths.organization.settings}`;
  const settingsAccountHref = `${basePaths.settings}/${viewPaths.settings.account}`;
  const settingsSecurityHref = `${basePaths.settings}/${viewPaths.settings.security}`;
  const settingsOrgsHref = `${basePaths.settings}/${organizationViewPaths.settings.organizations}`;

  const quickSteps = [
    {
      title: activeOrganization
        ? `${activeOrganization.name} · ${organizationLocalization.people}`
        : organizationLocalization.createOrganization,
      description: activeOrganization
        ? organizationLocalization.inviteMemberDescription
        : organizationLocalization.organizationsDescription,
      href: activeOrganization ? orgPeopleHref : settingsOrgsHref,
      cta: activeOrganization
        ? organizationLocalization.people
        : organizationLocalization.organizations,
    },
    ...(activeOrganization && canReadRoles.data?.success
      ? [
          {
            title: organizationLocalization.roles,
            description: organizationLocalization.rolesDescription,
            href: orgRolesHref,
            cta: organizationLocalization.manage,
          },
        ]
      : [
          {
            title: authLocalization.settings.security,
            description: `${authLocalization.settings.changePassword}, ${authLocalization.settings.linkedAccounts}, ${authLocalization.settings.activeSessions}`,
            href: settingsSecurityHref,
            cta: authLocalization.settings.security,
          },
        ]),
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Banner */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl sm:text-2xl">Welcome back, {displayName}</CardTitle>
              <Badge variant={emailVerified ? "secondary" : "outline"}>
                {emailVerified ? "Verified" : "Unverified"}
              </Badge>
            </div>
            <CardDescription>
              <span className="text-foreground font-medium">{email}</span>
              {" · "}
              {activeOrganization ? (
                <>
                  <span className="text-foreground font-medium">{activeOrganization.name}</span>
                  {memberRoles.length > 0 ? (
                    <>
                      {" "}
                      (<span className="capitalize">{memberRoles.join(", ")}</span>)
                    </>
                  ) : null}
                </>
              ) : (
                <span className="text-foreground font-medium">
                  {organizationLocalization.personalAccount}
                </span>
              )}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={settingsAccountHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {authLocalization.settings.account}
              <ArrowUpRight data-icon="inline-end" />
            </Link>

            <Button
              variant="outline"
              size="sm"
              processing={isSigningOut}
              onClick={() => {
                void confirm({
                  title: "Sign out of your account?",
                  description: "You will need to sign in again to access your workspace.",
                  confirmLabel: authLocalization.auth.signOut,
                  variant: "default",
                  onConfirm: async () => {
                    await signOut();
                  },
                });
              }}
            >
              {!isSigningOut && <LogOut data-icon="inline-start" />}
              {authLocalization.auth.signOut}
            </Button>
          </div>
        </CardHeader>
      </Card>

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>{organizationLocalization.organization}</CardDescription>
              <Building2 className="text-primary size-4" />
            </div>
            <CardTitle className="flex items-center gap-2 truncate text-xl">
              {activeOrganization ? (
                <>
                  <OrganizationLogo organization={activeOrganization} size="sm" />
                  <span className="truncate">{activeOrganization.name}</span>
                </>
              ) : (
                organizationLocalization.personalAccount
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {activeOrganization ? (
                <>
                  <span className="font-mono">{activeOrganization.slug}</span>
                  {memberCount !== undefined
                    ? ` · ${memberCount} ${organizationLocalization.members.toLowerCase()}`
                    : ""}
                </>
              ) : (
                organizationLocalization.organizationsDescription
              )}
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>{organizationLocalization.role}</CardDescription>
              <KeyRound className="text-primary size-4" />
            </div>
            <CardTitle className="flex flex-wrap items-center gap-1.5 text-xl">
              {activeOrganization ? (
                memberRoles.length > 0 ? (
                  memberRoles.map((role) => (
                    <Badge key={role} variant="secondary" className="text-sm capitalize">
                      {role}
                    </Badge>
                  ))
                ) : (
                  <Spinner className="size-4" />
                )
              ) : (
                organizationLocalization.personalAccount
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {activeOrganization ? activeOrganization.name : authLocalization.settings.account}
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="sm:col-span-2 lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>{authLocalization.settings.security}</CardDescription>
              <ShieldCheck className="text-primary size-4" />
            </div>
            <CardTitle className="flex items-center gap-2 text-xl">
              {emailVerified ? "Verified" : "Verification Pending"}
              <UserCheck className="text-primary size-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {emailVerified
                ? "Encrypted HTTP-only session active on this device."
                : "Verify your email to secure account recovery and invites."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Active Workspace & Permissions Context */}
      {activeOrganization && (
        <Card key={activeOrganization.id} size="sm">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Users className="text-primary size-4" />
                {organizationLocalization.permissions}
              </CardTitle>
              <CardDescription>
                {activeOrganization.name}
                {memberRoles.length > 0 ? ` · ${memberRoles.join(", ")}` : ""}
              </CardDescription>
            </div>
            <Link
              href={orgSettingsHref}
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              {organizationLocalization.manage}
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {grantedCapabilities.length > 0 ? (
                grantedCapabilities.map((cap) => (
                  <Badge key={cap.key} variant="outline" className="gap-1.5">
                    <CheckCircle2 className="text-primary size-3" />
                    {cap.label}
                  </Badge>
                ))
              ) : (
                <span className="text-muted-foreground text-xs">—</span>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Next Steps */}
      <div className="grid gap-4 lg:grid-cols-2">
        {quickSteps.map((item) => (
          <Card key={item.title} size="sm">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="text-primary size-4 shrink-0" />
                  {item.title}
                </CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </div>
              <Link
                href={item.href}
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "shrink-0",
                })}
              >
                {item.cta}
                <ArrowUpRight data-icon="inline-end" />
              </Link>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
