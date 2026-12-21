"use client";

import type { ReactNode } from "react";
import { usePathname } from "next/navigation";

import { Settings } from "@/components/auth/settings/settings";

const SETTINGS_VIEWS = new Set(["account", "security", "organizations"]);

export function SettingsLayoutClient({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const segment = pathname.startsWith("/settings/")
    ? pathname.slice("/settings/".length).split("/")[0]
    : "account";

  if (!segment || !SETTINGS_VIEWS.has(segment)) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Settings path={segment} />
    </div>
  );
}
