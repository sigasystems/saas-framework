"use client";

import Link from "next/link";

import { adminPlugin } from "@better-auth-ui/core/plugins/admin";
import { useAuthPlugin } from "@better-auth-ui/react";
import {
  Activity,
  ArrowUpRight,
  Ban,
  Building2,
  KeyRound,
  ShieldCheck,
  UserCheck,
  Users,
} from "lucide-react";

import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { AdminPlatformOverview } from "@/lib/admin";

type AdminOverviewProps = {
  overview: AdminPlatformOverview;
};

/**
 * Super Admin platform overview: KPI cards, recent tenants, and quick management links.
 */
export function AdminOverview({ overview }: AdminOverviewProps) {
  const { localization } = useAuthPlugin(adminPlugin);
  const { metrics, recentOrganizations } = overview;

  const metricCards = [
    {
      label: localization.users,
      value: metrics.totalUsers,
      detail: `${metrics.verifiedUsers} ${localization.emailVerified.toLowerCase()}`,
      icon: Users,
    },
    {
      label: "Organizations",
      value: metrics.totalOrganizations,
      detail: `${metrics.totalMemberships} total memberships`,
      icon: Building2,
    },
    {
      label: localization.sessions,
      value: metrics.activeSessions,
      detail: "Non-expired sessions across platform",
      icon: Activity,
    },
    {
      label: "Custom Roles",
      value: metrics.customRoles,
      detail: "Dynamic RBAC roles configured",
      icon: KeyRound,
    },
    {
      label: "Platform Admins",
      value: metrics.adminUsers,
      detail: "Admin & Super Admin accounts",
      icon: ShieldCheck,
    },
    {
      label: localization.banned,
      value: metrics.bannedUsers,
      detail: "Currently restricted accounts",
      icon: Ban,
    },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metricCards.map((card) => {
          const Icon = card.icon;
          return (
            <Card key={card.label} size="sm">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardDescription>{card.label}</CardDescription>
                  <Icon className="text-primary size-4" />
                </div>
                <CardTitle className="text-2xl tabular-nums">{card.value}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground text-xs">{card.detail}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-4">
            <div>
              <CardTitle className="text-base">Recent Organizations</CardTitle>
              <CardDescription>Newest workspaces provisioned across the platform.</CardDescription>
            </div>
            <Link
              href="/admin/organizations"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              View all
              <ArrowUpRight data-icon="inline-end" />
            </Link>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            {recentOrganizations.length === 0 ? (
              <p className="text-muted-foreground text-sm">No organizations created yet.</p>
            ) : (
              recentOrganizations.map((org) => (
                <div
                  key={org.id}
                  className="border-border flex items-center justify-between gap-3 rounded-lg border p-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <OrganizationLogo
                      organization={{
                        id: org.id,
                        name: org.name,
                        slug: org.slug,
                        logo: org.logo,
                      }}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{org.name}</p>
                      <p className="text-muted-foreground truncate font-mono text-xs">{org.slug}</p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <Badge variant="secondary">
                      {org.memberCount} member{org.memberCount === 1 ? "" : "s"}
                    </Badge>
                    {org.customRoleCount > 0 && (
                      <Badge variant="outline">{org.customRoleCount} roles</Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Administration Actions</CardTitle>
            <CardDescription>
              Direct platform controls backed by Better Auth Admin &amp; RBAC.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <Link
              href="/admin/users"
              className="border-border hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <UserCheck className="text-primary size-4 shrink-0" />
                <div>
                  <p className="text-sm font-medium">{localization.users}</p>
                  <p className="text-muted-foreground text-xs">{localization.usersDescription}</p>
                </div>
              </div>
              <ArrowUpRight className="text-muted-foreground size-4 shrink-0" />
            </Link>

            <Link
              href="/admin/organizations"
              className="border-border hover:bg-muted/50 flex items-center justify-between rounded-lg border p-3 transition-colors"
            >
              <div className="flex items-center gap-3">
                <Building2 className="text-primary size-4 shrink-0" />
                <div>
                  <p className="text-sm font-medium">Organizations Directory</p>
                  <p className="text-muted-foreground text-xs">
                    Inspect tenants, owners, member counts, and custom RBAC usage.
                  </p>
                </div>
              </div>
              <ArrowUpRight className="text-muted-foreground size-4 shrink-0" />
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
