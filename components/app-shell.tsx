"use client";

import type { ReactNode } from "react";
import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

import { useSession } from "@better-auth-ui/react";
import { useActiveOrganization } from "@better-auth-ui/react/plugins/organization";
import { cn } from "cn";
import {
  CreditCard,
  History,
  LayoutDashboard,
  type LucideIcon,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { OrganizationSwitcher } from "@/components/auth/organization/organization-switcher";
import { UserButton } from "@/components/auth/user/user-button";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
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

function getPageHeader(pathname: string) {
  if (pathname.startsWith("/settings/security")) {
    return {
      title: "Security",
      description: "Manage your password, linked accounts, and active sessions.",
    };
  }
  if (pathname.startsWith("/settings/organizations")) {
    return {
      title: "Workspaces",
      description: "Create organizations and respond to pending invitations.",
    };
  }
  if (pathname.startsWith("/billing")) {
    return {
      title: "Billing & Plans",
      description: "Manage your subscription, plan features, and Stripe billing portal.",
    };
  }
  if (pathname.startsWith("/settings")) {
    return {
      title: "Account",
      description: "Update your profile details and email address.",
    };
  }
  if (pathname.startsWith("/organization/audit")) {
    return {
      title: "Audit Log",
      description: "Review recent security and workspace activity for this organization.",
    };
  }
  if (pathname.startsWith("/organization/people")) {
    return {
      title: "Members & Invites",
      description: "Manage organization members, roles, and pending invites.",
    };
  }
  if (pathname.startsWith("/organization")) {
    return {
      title: "Organization Settings",
      description: "Update your organization profile, logo, and workspace options.",
    };
  }
  if (pathname.startsWith("/admin")) {
    return {
      title: "Super Admin",
      description: "Platform-wide user management, moderation, and organization overview.",
    };
  }
  return {
    title: "Dashboard",
    description: "Overview of your account and active workspace.",
  };
}

function SidebarNav({
  groups,
  pathname,
  onNavigate,
  collapsed = false,
}: {
  groups: NavGroup[];
  pathname: string;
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
                (item.href === "/settings/account" && pathname === "/settings") ||
                (item.href === "/organization/settings" && pathname === "/organization");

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [stoppingImpersonation, setStoppingImpersonation] = useState(false);
  const { data: session } = useSession(authClient);
  const { data: activeOrganization } = useActiveOrganization(authClient);
  const userRole = (session?.user as { role?: string | null } | undefined)?.role;
  const isAdmin = userRole === "admin" || userRole === "superadmin";
  const impersonatedBy = (session?.session as { impersonatedBy?: string | null } | undefined)
    ?.impersonatedBy;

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

  const { title, description } = getPageHeader(pathname);

  const navGroups: NavGroup[] = [
    {
      label: "Workspace",
      items: [
        {
          href: "/dashboard",
          label: "Dashboard",
          icon: LayoutDashboard,
        },
        ...(activeOrganization
          ? [
              {
                href: "/organization/settings",
                label: "Org Settings",
                icon: Settings,
              },
              {
                href: "/organization/roles",
                label: "Roles & Permissions",
                icon: ShieldAlert,
              },
              {
                href: "/organization/people",
                label: "Members & Invites",
                icon: Users,
              },
              {
                href: "/organization/audit",
                label: "Audit Log",
                icon: History,
              },
            ]
          : []),
      ],
    },
    {
      label: "Account",
      items: [
        {
          href: "/settings/account",
          label: "Account",
          icon: Settings,
        },
        {
          href: "/settings/security",
          label: "Security",
          icon: ShieldAlert,
        },
        {
          href: "/settings/organizations",
          label: "Organizations",
          icon: LayoutDashboard,
        },
        {
          href: "/billing",
          label: "Billing & Plans",
          icon: CreditCard,
        },
      ],
    },
    ...(isAdmin
      ? [
          {
            label: "Platform",
            items: [
              {
                href: "/admin",
                label: "Overview",
                icon: ShieldAlert,
              },
              {
                href: "/admin?tab=users",
                label: "Users",
                icon: Users,
              },
              {
                href: "/admin?tab=organizations",
                label: "Organizations",
                icon: LayoutDashboard,
              },
              {
                href: "/admin?tab=subscriptions",
                label: "Subscriptions",
                icon: CreditCard,
              },
              {
                href: "/admin?tab=audit",
                label: "Audit Logs",
                icon: History,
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
            <SidebarNav groups={navGroups} pathname={pathname} collapsed={sidebarCollapsed} />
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

            <div className="flex shrink-0 items-center gap-2 md:hidden">
              <UserButton size="icon" align="end" />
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
                onNavigate={() => setMobileMenuOpen(false)}
              />
            </nav>
          )}
        </header>

        <main className="min-w-0 flex-1 p-4 sm:p-6 lg:p-8">
          {impersonatedBy ? (
            <div className="text-foreground mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/40 bg-amber-500/10 px-4 py-2.5 text-sm">
              <div className="flex items-center gap-2">
                <ShieldAlert className="size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                <span>
                  You are currently impersonating{" "}
                  <span className="font-semibold">{session?.user?.email}</span>.
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                processing={stoppingImpersonation}
                onClick={async () => {
                  setStoppingImpersonation(true);
                  const { error } = await authClient.admin.stopImpersonating();
                  setStoppingImpersonation(false);
                  if (error) {
                    toast.error(error.message ?? "Failed to stop impersonating");
                    return;
                  }
                  toast.success("Returned to your admin session");
                  router.push("/admin");
                  router.refresh();
                }}
              >
                Stop impersonating
              </Button>
            </div>
          ) : null}
          {children}
        </main>
      </div>
    </div>
  );
}
