"use client";

import { type ReactNode, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import {
  type AdminAuthClient,
  adminPlugin,
  isImpersonatingSession,
} from "@better-auth-ui/core/plugins/admin";
import {
  memberRoleLabels,
  type OrganizationAuthClient,
  organizationPlugin,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import { useAdminPermission, useStopImpersonating } from "@better-auth-ui/react/plugins/admin";
import {
  useActiveMemberRole,
  useActiveOrganization,
  useHasPermission,
} from "@better-auth-ui/react/plugins/organization";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "cn";
import {
  Building2,
  KeyRound,
  LayoutDashboard,
  LayoutGrid,
  type LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  Shield,
  ShieldAlert,
  User2,
  Users,
  X,
} from "lucide-react";

import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import { OrganizationSwitcher } from "@/components/auth/organization/organization-switcher";
import { useOrganizationRoleLabels } from "@/components/auth/organization/use-organization-role-labels";
import { UserButton } from "@/components/auth/user/user-button";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { resetOrganizationCaches, useOrganizationScopeSync } from "@/lib/auth/organization-scope";
import { authClient } from "@/lib/auth-client";

type AppShellProps = {
  children: ReactNode;
};

type NavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

function SidebarNav({
  groups,
  pathname,
  settingsAccountHref,
  settingsBasePath,
  orgSettingsHref,
  orgBasePath,
  onNavigate,
  collapsed = false,
}: {
  groups: NavGroup[];
  pathname: string;
  settingsAccountHref: string;
  settingsBasePath: string;
  orgSettingsHref: string;
  orgBasePath: string;
  onNavigate?: () => void;
  collapsed?: boolean;
}) {
  return (
    <div className="flex flex-col gap-5">
      {groups.map((group) => (
        <div key={group.label} className="flex flex-col gap-1.5">
          {!collapsed && (
            <p className="text-muted-foreground px-2.5 text-[11px] font-semibold tracking-wider uppercase">
              {group.label}
            </p>
          )}
          <div className="flex flex-col gap-0.5">
            {group.items.map((item) => {
              const Icon = item.icon;
              const isActive =
                pathname === item.href ||
                (item.href === settingsAccountHref && pathname === settingsBasePath) ||
                (item.href === orgSettingsHref && pathname === orgBasePath);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={onNavigate}
                  title={item.label}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex items-center rounded-lg py-2 text-sm transition-colors",
                    collapsed ? "justify-center px-2" : "gap-2.5 px-2.5",
                    isActive
                      ? "bg-primary/10 text-primary font-semibold"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground font-medium"
                  )}
                >
                  <Icon className="size-4 shrink-0" />
                  {!collapsed && <span className="truncate">{item.label}</span>}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}

export function AppShell({ children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  useOrganizationScopeSync();

  const {
    basePaths,
    localization: authLocalization,
    viewPaths,
  } = useAuth<OrganizationAuthClient & AdminAuthClient>();
  const { localization: adminLocalization } = useAuthPlugin(adminPlugin);
  const {
    dynamicAccessControl,
    localization: organizationLocalization,
    viewPaths: organizationViewPaths,
  } = useAuthPlugin(organizationPlugin);
  const { data: session } = useSession(authClient);

  const { data: canAccessAdmin } = useAdminPermission(
    authClient,
    { user: ["list"] },
    { enabled: Boolean(session?.user.id) }
  );
  const isImpersonating = isImpersonatingSession(session);
  const stopImpersonating = useStopImpersonating(authClient, {
    onSuccess: async (data) => {
      await resetOrganizationCaches(queryClient, data.user.id, null);
      router.push("/admin/users");
      router.refresh();
    },
  });

  const { data: activeOrganization } = useActiveOrganization(authClient);
  const { data: activeMemberRole } = useActiveMemberRole(authClient, {
    query: { organizationId: activeOrganization?.id },
    enabled: Boolean(activeOrganization?.id),
  });
  const roleLabels = useOrganizationRoleLabels(activeOrganization?.id);
  const currentRoleLabel = activeMemberRole?.role
    ? memberRoleLabels(activeMemberRole.role, roleLabels).join(", ")
    : undefined;
  const { data: canReadRoles } = useHasPermission(authClient, {
    organizationId: activeOrganization?.id,
    permissions: { ac: ["read"] },
    enabled: dynamicAccessControl?.enabled === true && Boolean(activeOrganization?.id),
  });

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileMenuOpen]);

  const orgPeopleHref = `${basePaths.organization}/${organizationViewPaths.organization.people}`;
  const orgRolesHref = `${basePaths.organization}/${organizationViewPaths.organization.roles}`;
  const orgSettingsHref = `${basePaths.organization}/${organizationViewPaths.organization.settings}`;
  const settingsAccountHref = `${basePaths.settings}/${viewPaths.settings.account}`;
  const settingsSecurityHref = `${basePaths.settings}/${viewPaths.settings.security}`;
  const settingsOrgsHref = `${basePaths.settings}/${organizationViewPaths.settings.organizations}`;

  const getPageHeader = () => {
    if (pathname.startsWith("/admin/users")) {
      return {
        title: adminLocalization.users,
        description: adminLocalization.usersDescription,
      };
    }
    if (pathname.startsWith("/admin/organizations")) {
      return {
        title: organizationLocalization.organizations,
        description: organizationLocalization.organizationsDescription,
      };
    }
    if (pathname.startsWith("/admin")) {
      return {
        title: adminLocalization.admin,
        description: adminLocalization.overview,
      };
    }
    if (pathname.startsWith(settingsSecurityHref)) {
      return {
        title: authLocalization.settings.security,
        description: `${authLocalization.settings.changePassword} · ${authLocalization.settings.linkedAccounts} · ${authLocalization.settings.activeSessions}`,
      };
    }
    if (pathname.startsWith(settingsOrgsHref)) {
      return {
        title: organizationLocalization.organizations,
        description: organizationLocalization.organizationsDescription,
      };
    }
    if (pathname.startsWith(basePaths.settings)) {
      return {
        title: authLocalization.settings.account,
        description: `${authLocalization.settings.userProfile} · ${authLocalization.settings.changeEmail}`,
      };
    }
    if (pathname.startsWith(orgPeopleHref)) {
      return {
        title: organizationLocalization.people,
        description: organizationLocalization.inviteMemberDescription,
      };
    }
    if (pathname.startsWith(orgRolesHref)) {
      return {
        title: organizationLocalization.roles,
        description: organizationLocalization.rolesDescription,
      };
    }
    if (pathname.startsWith(basePaths.organization)) {
      return {
        title: organizationLocalization.organizationProfile,
        description: organizationLocalization.organizationsDescription,
      };
    }
    return {
      title: "Dashboard",
      description: activeOrganization
        ? `${activeOrganization.name}${currentRoleLabel ? ` · ${currentRoleLabel}` : ""}`
        : (session?.user.email ?? organizationLocalization.personalAccount),
    };
  };

  const { title, description } = getPageHeader();

  const navGroups: NavGroup[] = [
    {
      label: organizationLocalization.organization,
      items: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        ...(activeOrganization
          ? [
              {
                href: orgPeopleHref,
                label: organizationLocalization.people,
                icon: Users,
              },
              ...(canReadRoles?.success
                ? [
                    {
                      href: orgRolesHref,
                      label: organizationLocalization.roles,
                      icon: KeyRound,
                    },
                  ]
                : []),
              {
                href: orgSettingsHref,
                label: authLocalization.settings.settings,
                icon: Settings,
              },
            ]
          : []),
      ],
    },
    {
      label: authLocalization.settings.account,
      items: [
        {
          href: settingsAccountHref,
          label: authLocalization.settings.account,
          icon: User2,
        },
        {
          href: settingsSecurityHref,
          label: authLocalization.settings.security,
          icon: Shield,
        },
        {
          href: settingsOrgsHref,
          label: organizationLocalization.organizations,
          icon: Building2,
        },
      ],
    },
    ...(canAccessAdmin?.success
      ? [
          {
            label: adminLocalization.admin,
            items: [
              {
                href: "/admin",
                label: adminLocalization.overview,
                icon: LayoutGrid,
              },
              {
                href: "/admin/users",
                label: adminLocalization.users,
                icon: Users,
              },
              {
                href: "/admin/organizations",
                label: organizationLocalization.organizations,
                icon: Building2,
              },
            ],
          },
        ]
      : []),
  ];

  return (
    <div className="bg-muted/30 text-foreground flex min-h-svh flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "border-border bg-card sticky top-0 hidden h-svh shrink-0 flex-col justify-between border-r transition-all duration-200 md:flex",
          sidebarCollapsed ? "w-16 p-2" : "w-64 p-4"
        )}
      >
        <div className="flex min-h-0 flex-col gap-5 overflow-y-auto">
          <div
            className={cn(
              "flex items-center",
              sidebarCollapsed ? "justify-center" : "justify-between px-1.5"
            )}
          >
            <Link
              href="/"
              className="flex items-center gap-2.5 font-semibold tracking-tight"
              title="Siga"
            >
              <Image
                src="/siga-logo.png"
                alt="Siga Systems"
                width={28}
                height={28}
                className="size-7 shrink-0 rounded-md object-contain"
              />
              {!sidebarCollapsed && <span className="text-sm font-semibold">Siga</span>}
            </Link>
            {!sidebarCollapsed && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSidebarCollapsed(true)}
                aria-label="Collapse sidebar"
                title="Collapse sidebar"
              >
                <PanelLeftClose className="size-4" />
              </Button>
            )}
          </div>

          {sidebarCollapsed ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setSidebarCollapsed(false)}
                aria-label="Expand sidebar"
                title="Expand sidebar"
              >
                <PanelLeftOpen className="size-4" />
              </Button>
            </div>
          ) : (
            <OrganizationSwitcher className="border-border bg-background hover:bg-muted/60 w-full justify-between rounded-lg border px-2.5 py-2" />
          )}

          <nav aria-label="Workspace navigation">
            <SidebarNav
              groups={navGroups}
              pathname={pathname}
              settingsAccountHref={settingsAccountHref}
              settingsBasePath={basePaths.settings}
              orgSettingsHref={orgSettingsHref}
              orgBasePath={basePaths.organization}
            />
          </nav>
        </div>

        <div className="flex flex-col gap-3 pt-4">
          <Separator />
          <UserButton
            className={cn(
              "hover:bg-muted/60 w-full rounded-lg",
              sidebarCollapsed ? "justify-center px-0" : "justify-start"
            )}
            side="top"
            align="start"
          />
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="border-border bg-background/95 sticky top-0 z-20 border-b backdrop-blur-sm">
          <div className="flex h-16 w-full items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                aria-expanded={mobileMenuOpen}
                aria-label={mobileMenuOpen ? "Close navigation menu" : "Open navigation menu"}
                onClick={() => setMobileMenuOpen((open) => !open)}
              >
                {mobileMenuOpen ? <X /> : <Menu />}
              </Button>

              <div className="min-w-0">
                <h1 className="truncate text-sm font-semibold tracking-tight sm:text-lg">
                  {title}
                </h1>
                <p className="text-muted-foreground truncate text-xs sm:text-sm">{description}</p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              {activeOrganization ? (
                <Link
                  href={orgSettingsHref}
                  className="border-border bg-card hover:bg-muted/60 hidden items-center gap-2 rounded-full border px-2.5 py-1 text-xs transition-colors sm:flex"
                >
                  <OrganizationLogo
                    organization={activeOrganization}
                    size="sm"
                    className="size-4"
                  />
                  <span className="max-w-36 truncate font-medium">{activeOrganization.name}</span>
                  {currentRoleLabel && (
                    <Badge variant="secondary" className="px-1.5 py-0 text-[10px] capitalize">
                      {currentRoleLabel}
                    </Badge>
                  )}
                </Link>
              ) : (
                <Link
                  href={settingsOrgsHref}
                  className="border-border bg-card hover:bg-muted/60 hidden items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs transition-colors sm:flex"
                >
                  <Building2 className="text-muted-foreground size-3.5" />
                  <span className="text-muted-foreground font-medium">
                    {organizationLocalization.personalAccount}
                  </span>
                </Link>
              )}

              <div className="flex shrink-0 items-center gap-2 md:hidden">
                <UserButton size="icon" align="end" />
              </div>
            </div>
          </div>

          {/* Mobile Navigation Drawer */}
          {mobileMenuOpen && (
            <nav
              className="border-border bg-card flex flex-col gap-4 border-t p-4 md:hidden"
              aria-label="Mobile workspace navigation"
            >
              <OrganizationSwitcher className="border-border bg-background w-full justify-between rounded-lg border px-2.5 py-2" />
              <SidebarNav
                groups={navGroups}
                pathname={pathname}
                settingsAccountHref={settingsAccountHref}
                settingsBasePath={basePaths.settings}
                orgSettingsHref={orgSettingsHref}
                orgBasePath={basePaths.organization}
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </nav>
          )}
        </header>

        {isImpersonating && (
          <div
            role="status"
            className="text-foreground border-b border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs sm:px-6 lg:px-8"
          >
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span className="truncate font-medium">
                  {adminLocalization.impersonateUser}:{" "}
                  <span className="font-semibold">{session?.user.name || session?.user.email}</span>
                </span>
                {stopImpersonating.error && (
                  <span className="text-destructive truncate">
                    {stopImpersonating.error.message}
                  </span>
                )}
              </div>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={stopImpersonating.isPending}
                onClick={() => stopImpersonating.mutate(undefined)}
              >
                {adminLocalization.stopImpersonating}
              </Button>
            </div>
          </div>
        )}

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
