import { type ReactNode, Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { getAdminPlatformOverview, listPlatformOrganizations } from "@/lib/admin";
import { requireAdminSession } from "@/lib/session";

import { AdminLayoutClient } from "./admin-layout-client";

async function AuthenticatedAdminLayout({ children }: { children: ReactNode }) {
  await requireAdminSession("/admin");
  const [overview, organizations] = await Promise.all([
    getAdminPlatformOverview(),
    listPlatformOrganizations(),
  ]);

  return (
    <AdminLayoutClient overview={overview} organizations={organizations}>
      {children}
    </AdminLayoutClient>
  );
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[40vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedAdminLayout>{children}</AuthenticatedAdminLayout>
    </Suspense>
  );
}
