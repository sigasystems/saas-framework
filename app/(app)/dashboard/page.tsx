import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

import { DashboardClient } from "./dashboard-client";

async function AuthenticatedDashboard() {
  await requireServerSession("/dashboard");

  return <DashboardClient />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedDashboard />
    </Suspense>
  );
}
