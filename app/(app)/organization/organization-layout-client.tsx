"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { Organization } from "@/components/auth/organization/organization";

const ORGANIZATION_VIEWS = new Set(["settings", "people", "roles", "teams"]);

export function OrganizationLayoutClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const segment = pathname.startsWith("/organization/")
    ? pathname.slice("/organization/".length).split("/")[0]
    : "settings";

  if (!segment || !ORGANIZATION_VIEWS.has(segment)) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Organization path={segment} />
    </div>
  );
}
