import { Suspense } from "react";
import { notFound } from "next/navigation";

import { Settings } from "@/components/auth/settings/settings";

const SETTINGS_VIEWS = ["account", "security", "organizations"] as const;

export function generateStaticParams() {
  return SETTINGS_VIEWS.map((view) => ({ view }));
}

async function SettingsViewContent({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!SETTINGS_VIEWS.includes(view as (typeof SETTINGS_VIEWS)[number])) {
    notFound();
  }

  return (
    <div className="w-full">
      <Settings path={view} />
    </div>
  );
}

export default function SettingsViewPage({ params }: { params: Promise<{ view: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="bg-card text-muted-foreground rounded-xl border p-6 text-sm">
          Loading settings...
        </div>
      }
    >
      <SettingsViewContent params={params} />
    </Suspense>
  );
}
