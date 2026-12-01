import { notFound } from "next/navigation";

import { Settings } from "@/components/auth/settings/settings";

const SETTINGS_VIEWS = ["account", "security", "organizations"] as const;

export function generateStaticParams() {
  return SETTINGS_VIEWS.map((view) => ({ view }));
}

export default async function SettingsViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!SETTINGS_VIEWS.includes(view as (typeof SETTINGS_VIEWS)[number])) {
    notFound();
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Settings path={view} />
    </div>
  );
}
