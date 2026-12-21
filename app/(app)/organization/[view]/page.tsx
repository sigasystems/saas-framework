import { notFound } from "next/navigation";

const ORGANIZATION_VIEWS = ["settings", "people", "roles", "teams"] as const;

export function generateStaticParams() {
  return ORGANIZATION_VIEWS.map((view) => ({ view }));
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

  return null;
}
