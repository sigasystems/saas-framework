import { Suspense } from "react";
import { redirect } from "next/navigation";

import { BillingClient } from "@/app/(app)/billing/billing-client";
import { isStripeConfigured } from "@/lib/billing";
import { prisma } from "@/lib/db";
import { getPlanForReference } from "@/lib/features";
import { getServerSession } from "@/lib/session";

async function BillingContent() {
  const session = await getServerSession();
  if (!session) {
    redirect("/login");
  }

  const activeOrganizationId =
    (session.session as { activeOrganizationId?: string | null } | undefined)
      ?.activeOrganizationId ?? null;
  const referenceId = activeOrganizationId ?? session.user.id;
  const currentPlan = await getPlanForReference(referenceId);

  const activeSub = await prisma.subscription.findFirst({
    where: {
      referenceId,
      status: { in: ["active", "trialing"] },
    },
    orderBy: { periodEnd: "desc" },
    select: { cancelAtPeriodEnd: true },
  });

  return (
    <BillingClient
      currentPlanId={currentPlan.id}
      cancelAtPeriodEnd={Boolean(activeSub?.cancelAtPeriodEnd)}
      referenceId={referenceId}
      isOrganizationBilling={Boolean(activeOrganizationId)}
      stripeConfigured={isStripeConfigured()}
    />
  );
}

export default function BillingPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-card text-muted-foreground rounded-xl border p-6 text-sm">
          Loading billing details...
        </div>
      }
    >
      <BillingContent />
    </Suspense>
  );
}
