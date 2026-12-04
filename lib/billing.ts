import type { StripePlan } from "@better-auth/stripe";

import { getEnv } from "@/lib/env";

export type PlanId = "free" | "pro";

export type FeatureFlag = "audit-logs" | "custom-roles" | "unlimited-members" | "priority-support";

export interface PlanDefinition {
  id: PlanId;
  name: string;
  description: string;
  monthlyPriceLabel: string;
  features: readonly FeatureFlag[];
  featureLabels: readonly string[];
  limits: {
    members: number;
  };
}

export const PLANS: Record<PlanId, PlanDefinition> = {
  free: {
    id: "free",
    name: "Free",
    description: "Essential workspace features for small teams getting started.",
    monthlyPriceLabel: "$0 / month",
    features: [],
    featureLabels: [
      "Up to 3 workspace members",
      "Standard email & OAuth authentication",
      "Built-in workspace roles (Owner, Admin, Member)",
    ],
    limits: {
      members: 3,
    },
  },
  pro: {
    id: "pro",
    name: "Pro",
    description: "Full governance, custom roles, and audit logs for growing teams.",
    monthlyPriceLabel: "$29 / month",
    features: ["audit-logs", "custom-roles", "unlimited-members", "priority-support"],
    featureLabels: [
      "Unlimited workspace members",
      "Full Audit Log viewer & retention",
      "Custom dynamic roles & permissions",
      "Priority support",
    ],
    limits: {
      members: Number.POSITIVE_INFINITY,
    },
  },
};

export function isStripeConfigured(): boolean {
  const env = getEnv();
  return Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET);
}

export function getStripePlans(): StripePlan[] {
  const env = getEnv();
  if (!env.STRIPE_PRO_PRICE_ID) {
    return [];
  }

  return [
    {
      name: "pro",
      priceId: env.STRIPE_PRO_PRICE_ID,
      limits: {
        members: 100,
      },
      freeTrial: {
        days: 14,
      },
    },
  ];
}
