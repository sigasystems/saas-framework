import { notFound } from "next/navigation";

const SETTINGS_VIEWS = ["account", "security", "organizations"] as const;

export function generateStaticParams() {
  return SETTINGS_VIEWS.map((view) => ({ view }));
}

export default async function SettingsViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!SETTINGS_VIEWS.includes(view as (typeof SETTINGS_VIEWS)[number])) {
    notFound();
  }

  return null;
}
