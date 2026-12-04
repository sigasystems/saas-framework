import { Suspense } from "react";
import { notFound } from "next/navigation";

import { Organization } from "@/components/auth/organization/organization";

const ORGANIZATION_VIEWS = ["settings", "people", "roles", "teams"] as const;

export function generateStaticParams() {
  return ORGANIZATION_VIEWS.map((view) => ({ view }));
}

async function OrganizationViewContent({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!ORGANIZATION_VIEWS.includes(view as (typeof ORGANIZATION_VIEWS)[number])) {
    notFound();
  }

  return (
    <div className="w-full">
      <Organization path={view} />
    </div>
  );
}

export default function OrganizationViewPage({ params }: { params: Promise<{ view: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="bg-card text-muted-foreground rounded-xl border p-6 text-sm">
          Loading organization...
        </div>
      }
    >
      <OrganizationViewContent params={params} />
    </Suspense>
  );
}
