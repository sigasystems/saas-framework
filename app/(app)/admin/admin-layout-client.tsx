"use client";

import { type ReactNode, useCallback, useState } from "react";
import { usePathname } from "next/navigation";

import { AdminOrganizations } from "@/components/admin/admin-organizations";
import { AdminOverview } from "@/components/admin/admin-overview";
import { AdminShell, type AdminView } from "@/components/admin/admin-shell";
import { AdminUsers } from "@/components/admin/admin-users";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import type { AdminPlatformOverview, PlatformOrganizationSummary } from "@/lib/admin";

type AdminLayoutClientProps = {
  overview: AdminPlatformOverview;
  organizations: PlatformOrganizationSummary[];
  children: ReactNode;
};

const ADMIN_VIEW_HREFS: Record<AdminView, string> = {
  overview: "/admin",
  users: "/admin/users",
  organizations: "/admin/organizations",
};

function resolveAdminView(pathname: string): AdminView | null {
  if (pathname === "/admin") return "overview";
  if (pathname === "/admin/users") return "users";
  if (pathname === "/admin/organizations") return "organizations";
  return null;
}

export function AdminLayoutClient({ overview, organizations, children }: AdminLayoutClientProps) {
  const pathname = usePathname();
  const activeView = resolveAdminView(pathname);
  const [visitedViews, setVisitedViews] = useState<Set<AdminView>>(
    () => new Set(activeView ? [activeView] : ["overview"])
  );

  const switchView = useCallback((nextView: AdminView) => {
    setVisitedViews((prev) => {
      if (prev.has(nextView)) return prev;
      const next = new Set(prev);
      next.add(nextView);
      return next;
    });
    const targetPath = ADMIN_VIEW_HREFS[nextView];
    if (typeof window !== "undefined" && window.location.pathname !== targetPath) {
      window.history.pushState(null, "", targetPath);
    }
  }, []);

  if (!activeView) {
    return <>{children}</>;
  }

  const isTabMounted = (tab: AdminView) => tab === activeView || visitedViews.has(tab);

  return (
    <AdminShell activeView={activeView} onSelectView={switchView}>
      <Tabs value={activeView} className="w-full">
        <TabsContent value="overview" tabIndex={-1} keepMounted>
          {isTabMounted("overview") ? <AdminOverview overview={overview} /> : null}
        </TabsContent>

        <TabsContent value="users" tabIndex={-1} keepMounted>
          {isTabMounted("users") ? <AdminUsers /> : null}
        </TabsContent>

        <TabsContent value="organizations" tabIndex={-1} keepMounted>
          {isTabMounted("organizations") ? (
            <AdminOrganizations organizations={organizations} />
          ) : null}
        </TabsContent>
      </Tabs>
    </AdminShell>
  );
}
