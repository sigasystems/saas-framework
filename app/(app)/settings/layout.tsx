import { type ReactNode, Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

import { SettingsLayoutClient } from "./settings-layout-client";

async function AuthenticatedSettingsLayout({ children }: { children: ReactNode }) {
  await requireServerSession("/settings/account");

  return <SettingsLayoutClient>{children}</SettingsLayoutClient>;
}

export default function SettingsLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedSettingsLayout>{children}</AuthenticatedSettingsLayout>
    </Suspense>
  );
}
