import { Suspense } from "react";

import { Organization } from "@/components/auth/organization/organization";
import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

async function AuthenticatedOrganization() {
  await requireServerSession("/organization/settings");

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Organization view="settings" />
    </div>
  );
}

export default function OrganizationPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedOrganization />
    </Suspense>
  );
}
