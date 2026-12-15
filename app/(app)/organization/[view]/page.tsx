import { Suspense } from "react";
import { notFound } from "next/navigation";

import { Organization } from "@/components/auth/organization/organization";
import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

const ORGANIZATION_VIEWS = ["settings", "people", "roles"] as const;

export function generateStaticParams() {
  return ORGANIZATION_VIEWS.map((view) => ({ view }));
}

async function AuthenticatedOrganizationView({ view }: { view: string }) {
  await requireServerSession(`/organization/${view}`);

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Organization path={view} />
    </div>
  );
}

export default async function OrganizationViewPage({
  params,
}: {
  params: Promise<{ view: string }>;
}) {
  const { view } = await params;

  if (!ORGANIZATION_VIEWS.includes(view as (typeof ORGANIZATION_VIEWS)[number])) {
    notFound();
  }

  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedOrganizationView view={view} />
    </Suspense>
  );
}
