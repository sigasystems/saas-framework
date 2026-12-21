import { notFound } from "next/navigation";

const ADMIN_VIEWS = ["users", "organizations"] as const;
type AdminRouteView = (typeof ADMIN_VIEWS)[number];

function isAdminRouteView(view: string): view is AdminRouteView {
  return ADMIN_VIEWS.includes(view as AdminRouteView);
}

export function generateStaticParams() {
  return ADMIN_VIEWS.map((view) => ({ view }));
}

export default async function AdminViewPage({ params }: { params: Promise<{ view: string }> }) {
  const { view } = await params;

  if (!isAdminRouteView(view)) {
    notFound();
  }

  return null;
}
