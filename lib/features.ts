import { AppError } from "@/core/errors";
import { type FeatureFlag, type PlanDefinition, type PlanId, PLANS } from "@/lib/billing";
import { prisma } from "@/lib/db";

const ACTIVE_SUBSCRIPTION_STATUSES = new Set(["active", "trialing"]);

export async function getPlanForReference(
  referenceId: string | null | undefined
): Promise<PlanDefinition> {
  if (!referenceId) {
    return PLANS.free;
  }

  const subscription = await prisma.subscription.findFirst({
    where: {
      referenceId,
      status: {
        in: Array.from(ACTIVE_SUBSCRIPTION_STATUSES),
      },
    },
    orderBy: {
      periodEnd: "desc",
    },
  });

  if (!subscription) {
    return PLANS.free;
  }

  const planId = subscription.plan.toLowerCase() as PlanId;
  return PLANS[planId] ?? PLANS.free;
}

export async function hasFeature(
  referenceId: string | null | undefined,
  feature: FeatureFlag
): Promise<boolean> {
  const plan = await getPlanForReference(referenceId);
  return plan.features.includes(feature);
}

export async function requireFeature(
  referenceId: string | null | undefined,
  feature: FeatureFlag
): Promise<void> {
  const enabled = await hasFeature(referenceId, feature);
  if (!enabled) {
    throw new AppError({
      message: `Your current plan does not include the "${feature}" feature. Upgrade to Pro to unlock it.`,
      code: "FORBIDDEN",
      statusCode: 403,
    });
  }
}
