import { Suspense } from "react";

import { Settings } from "@/components/auth/settings/settings";
import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

async function AuthenticatedSettings() {
  await requireServerSession("/settings/account");

  return (
    <div className="mx-auto w-full max-w-3xl">
      <Settings view="account" />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedSettings />
    </Suspense>
  );
}
