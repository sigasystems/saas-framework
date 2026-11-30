import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { requireServerSession } from "@/lib/session";

import { DashboardClient } from "./dashboard-client";

async function AuthenticatedDashboard() {
  const session = await requireServerSession("/dashboard");
  return <DashboardClient email={session.user.email} />;
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="">
          <Spinner color="current" />
        </div>
      }
    >
      <AuthenticatedDashboard />
    </Suspense>
  );
}
