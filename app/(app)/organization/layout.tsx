import { type ReactNode, Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

import { OrganizationLayoutClient } from "./organization-layout-client";

async function AuthenticatedOrganizationLayout({ children }: { children: ReactNode }) {
  await requireServerSession("/organization/settings");

  return <OrganizationLayoutClient>{children}</OrganizationLayoutClient>;
}

export default function OrganizationLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedOrganizationLayout>{children}</AuthenticatedOrganizationLayout>
    </Suspense>
  );
}
