import { Suspense } from "react";

import { SecuritySettings } from "@/components/auth/settings/security/security-settings";
import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

async function AuthenticatedSettings() {
  await requireServerSession("/settings");

  return (
    <div className="mx-auto w-full max-w-3xl p-4 sm:p-6">
      <SecuritySettings />
    </div>
  );
}

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <div className="my-auto flex justify-center">
          <Spinner color="current" />
        </div>
      }
    >
      <AuthenticatedSettings />
    </Suspense>
  );
}
