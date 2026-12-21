"use client";

import { useState } from "react";

import { Check, CreditCard, Sparkles } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { type PlanId, PLANS } from "@/lib/billing";

interface BillingClientProps {
  currentPlanId: PlanId;
  cancelAtPeriodEnd: boolean;
  referenceId: string;
  isOrganizationBilling: boolean;
  stripeConfigured: boolean;
}

export function BillingClient({
  currentPlanId,
  cancelAtPeriodEnd,
  referenceId,
  isOrganizationBilling,
  stripeConfigured,
}: BillingClientProps) {
  const [loadingAction, setLoadingAction] = useState<string | null>(null);

  async function handleUpgrade() {
    if (!stripeConfigured) {
      toast.error("Stripe is not configured in this environment.");
      return;
    }

    setLoadingAction("upgrade");
    try {
      const origin = window.location.origin;
      const { error } = await authClient.subscription.upgrade({
        plan: "pro",
        referenceId,
        successUrl: `${origin}/billing?status=success`,
        cancelUrl: `${origin}/billing?status=canceled`,
      });

      if (error) {
        toast.error(error.message ?? "Unable to start checkout.");
      }
    } catch {
      toast.error("Unable to start Stripe checkout.");
    } finally {
      setLoadingAction(null);
    }
  }

  async function handleBillingPortal() {
    if (!stripeConfigured) {
      toast.error("Stripe is not configured in this environment.");
      return;
    }

    setLoadingAction("portal");
    try {
      const origin = window.location.origin;
      const { data, error } = await authClient.subscription.billingPortal({
        referenceId,
        returnUrl: `${origin}/billing`,
      });

      if (error) {
        toast.error(error.message ?? "Unable to open billing portal.");
        return;
      }

      if (data?.url) {
        window.location.href = data.url;
      }
    } catch {
      toast.error("Unable to open Stripe billing portal.");
    } finally {
      setLoadingAction(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="bg-card flex flex-wrap items-center justify-between gap-4 rounded-xl border p-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold">
              {isOrganizationBilling ? "Workspace Subscription" : "Personal Subscription"}
            </h2>
            <Badge variant={currentPlanId === "pro" ? "default" : "secondary"}>
              {PLANS[currentPlanId].name} Plan
            </Badge>
            {cancelAtPeriodEnd && <Badge variant="outline">Cancels at period end</Badge>}
          </div>
          <p className="text-muted-foreground text-sm">
            {stripeConfigured
              ? "Subscriptions are managed securely via Better Auth & Stripe."
              : "Stripe keys are not configured. Set STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, and STRIPE_PRO_PRICE_ID in .env to enable live billing."}
          </p>
        </div>

        {currentPlanId === "pro" && (
          <Button
            variant="outline"
            onClick={handleBillingPortal}
            disabled={loadingAction !== null || !stripeConfigured}
          >
            <CreditCard className="mr-2 size-4" />
            {loadingAction === "portal" ? "Opening Portal..." : "Manage Billing"}
          </Button>
        )}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {(Object.keys(PLANS) as PlanId[]).map((planKey) => {
          const plan = PLANS[planKey];
          const isCurrent = currentPlanId === plan.id;

          return (
            <Card key={plan.id} className={isCurrent ? "border-primary" : undefined}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2">
                    {plan.id === "pro" && <Sparkles className="text-primary size-4" />}
                    {plan.name}
                  </CardTitle>
                  {isCurrent && <Badge variant="outline">Current Plan</Badge>}
                </div>
                <CardDescription>{plan.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-2xl font-bold">{plan.monthlyPriceLabel}</div>
                <ul className="space-y-2 text-sm">
                  {plan.featureLabels.map((label) => (
                    <li key={label} className="flex items-center gap-2">
                      <Check className="text-primary size-4" />
                      <span>{label}</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
              <CardFooter>
                {plan.id === "pro" && !isCurrent ? (
                  <Button
                    className="w-full"
                    onClick={handleUpgrade}
                    disabled={loadingAction !== null || !stripeConfigured}
                  >
                    {loadingAction === "upgrade" ? "Redirecting to Stripe..." : "Upgrade to Pro"}
                  </Button>
                ) : (
                  <Button className="w-full" variant="secondary" disabled>
                    {isCurrent ? "Active Plan" : "Included"}
                  </Button>
                )}
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
