import { Suspense } from "react";
import { notFound } from "next/navigation";

import { Settings } from "@/components/auth/settings/settings";
import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

const SETTINGS_VIEWS = ["account", "security", "organizations"] as const;

export function generateStaticParams() {
  return SETTINGS_VIEWS.map((view) => ({ view }));
}

async function AuthenticatedSettingsView({ view }: { view: string }) {
  await requireServerSession(`/settings/${view}`);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Settings path={view} />
    </div>
  );
}

export default async function SettingsViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!SETTINGS_VIEWS.includes(view as (typeof SETTINGS_VIEWS)[number])) {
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
      <AuthenticatedSettingsView view={view} />
    </Suspense>
  );
}
