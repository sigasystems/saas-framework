"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { type AdminAuthClient, adminPlugin } from "@better-auth-ui/core/plugins/admin";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import { cn } from "cn";
import { Building2, LayoutGrid, ShieldAlert, Users } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { PLATFORM_ROLE_LABELS, type PlatformRole } from "@/lib/auth/admin-permissions";

export type AdminView = "overview" | "users" | "organizations";

type AdminShellProps = {
  activeView?: AdminView;
  onSelectView?: (view: AdminView) => void;
  children: ReactNode;
};

const ADMIN_TABS: { id: AdminView; href: string; icon: typeof LayoutGrid }[] = [
  { id: "overview", href: "/admin", icon: LayoutGrid },
  { id: "users", href: "/admin/users", icon: Users },
  { id: "organizations", href: "/admin/organizations", icon: Building2 },
];

function formatPlatformRoles(roleValue: string | null | undefined): string[] {
  if (!roleValue) return [];
  return roleValue
    .split(",")
    .map((role) => role.trim())
    .filter(Boolean)
    .map((role) => PLATFORM_ROLE_LABELS[role as PlatformRole] ?? role);
}

/**
 * Shared header and view navigation for `/admin` routes.
 */
export function AdminShell({ activeView, onSelectView, children }: AdminShellProps) {
  const pathname = usePathname();
  const { authClient } = useAuth<AdminAuthClient>();
  const { localization } = useAuthPlugin(adminPlugin);
  const { data: session } = useSession(authClient);

  const resolvedView: AdminView =
    activeView ??
    (pathname.startsWith("/admin/users")
      ? "users"
      : pathname.startsWith("/admin/organizations")
        ? "organizations"
        : "overview");

  const actorRoles = formatPlatformRoles(
    (session?.user as { role?: string | null } | undefined)?.role
  );

  const tabLabels: Record<AdminView, string> = {
    overview: localization.overview,
    users: localization.users,
    organizations: "Organizations",
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <div className="border-border bg-card flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="bg-primary/10 text-primary flex size-9 shrink-0 items-center justify-center rounded-lg">
            <ShieldAlert className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{localization.admin}</p>
            <p className="text-muted-foreground truncate text-xs">
              {localization.usersDescription}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {actorRoles.map((role) => (
            <Badge key={role} variant="secondary">
              {role}
            </Badge>
          ))}
        </div>
      </div>

      <nav
        aria-label={localization.admin}
        className="border-border bg-muted/40 flex w-fit flex-wrap items-center gap-1 rounded-lg border p-1"
      >
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = resolvedView === tab.id;
          const tabClassName = cn(
            "flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm transition-colors",
            isActive
              ? "bg-background text-foreground font-medium shadow-xs"
              : "text-muted-foreground hover:text-foreground"
          );

          if (onSelectView) {
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => onSelectView(tab.id)}
                className={tabClassName}
              >
                <Icon className="size-3.5" />
                <span>{tabLabels[tab.id]}</span>
              </button>
            );
          }

          return (
            <Link
              key={tab.id}
              href={tab.href}
              prefetch
              aria-current={isActive ? "page" : undefined}
              className={tabClassName}
            >
              <Icon className="size-3.5" />
              <span>{tabLabels[tab.id]}</span>
            </Link>
          );
        })}
      </nav>

      {children}
    </div>
  );
}
