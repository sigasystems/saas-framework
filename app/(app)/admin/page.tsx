import { Suspense } from "react";

import { Spinner } from "@/components/ui/spinner";
import { prisma } from "@/lib/db";
import { requireAdminSession } from "@/lib/session";

import { AdminClient } from "./admin-client";

async function AuthenticatedAdmin() {
  const session = await requireAdminSession("/admin");
  const now = new Date();

  const [
    totalUsers,
    totalOwners,
    totalOrganizations,
    activeSessions,
    pendingInvitations,
    activeSubscriptions,
    organizations,
    subscriptions,
    auditLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.member.count({ where: { role: "owner" } }),
    prisma.organization.count(),
    prisma.session.count({ where: { expiresAt: { gt: now } } }),
    prisma.invitation.count({ where: { status: "pending", expiresAt: { gt: now } } }),
    prisma.subscription.count({ where: { status: { in: ["active", "trialing"] } } }),
    prisma.organization.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        name: true,
        slug: true,
        createdAt: true,
        members: {
          where: { role: "owner" },
          take: 1,
          select: {
            user: {
              select: {
                id: true,
                name: true,
                email: true,
              },
            },
          },
        },
        _count: {
          select: {
            members: true,
            invitations: {
              where: { status: "pending" },
            },
          },
        },
      },
    }),
    prisma.subscription.findMany({
      orderBy: { periodEnd: "desc" },
      take: 50,
      select: {
        id: true,
        plan: true,
        referenceId: true,
        stripeCustomerId: true,
        stripeSubscriptionId: true,
        status: true,
        periodStart: true,
        periodEnd: true,
        trialEnd: true,
        cancelAtPeriodEnd: true,
        canceledAt: true,
        seats: true,
        billingInterval: true,
      },
    }),
    prisma.auditLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        actorEmail: true,
        action: true,
        targetId: true,
        ipAddress: true,
        createdAt: true,
      },
    }),
  ]);

  const ownerUserIds = Array.from(
    new Set(organizations.map((org) => org.members[0]?.user.id).filter(Boolean) as string[])
  );

  const subReferenceIds = Array.from(new Set(subscriptions.map((s) => s.referenceId)));
  const [subUsers, subOrgs] = subReferenceIds.length
    ? await Promise.all([
        prisma.user.findMany({
          where: { id: { in: subReferenceIds } },
          select: { id: true, name: true, email: true },
        }),
        prisma.organization.findMany({
          where: { id: { in: subReferenceIds } },
          select: { id: true, name: true, slug: true },
        }),
      ])
    : [[], []];

  const userMap = new Map(subUsers.map((u) => [u.id, u]));
  const orgMap = new Map(subOrgs.map((o) => [o.id, o]));

  return (
    <AdminClient
      currentUserId={session.user.id}
      ownerUserIds={ownerUserIds}
      stats={{
        totalUsers,
        totalOwners,
        totalOrganizations,
        activeSessions,
        pendingInvitations,
        activeSubscriptions,
      }}
      subscriptions={subscriptions.map((sub) => {
        const user = userMap.get(sub.referenceId);
        const org = orgMap.get(sub.referenceId);
        return {
          id: sub.id,
          plan: sub.plan,
          referenceId: sub.referenceId,
          ownerLabel: org
            ? `${org.name} (${org.slug})`
            : user
              ? `${user.name} (${user.email})`
              : sub.referenceId,
          ownerType: org ? "Organization" : user ? "User" : "Unknown",
          status: sub.status ?? "incomplete",
          cancelAtPeriodEnd: Boolean(sub.cancelAtPeriodEnd),
          canceledAt: sub.canceledAt ? sub.canceledAt.toISOString() : null,
          periodStart: sub.periodStart ? sub.periodStart.toISOString() : null,
          periodEnd: sub.periodEnd ? sub.periodEnd.toISOString() : null,
          trialEnd: sub.trialEnd ? sub.trialEnd.toISOString() : null,
          seats: sub.seats ?? null,
          billingInterval: sub.billingInterval ?? null,
          stripeCustomerId: sub.stripeCustomerId ?? null,
          stripeSubscriptionId: sub.stripeSubscriptionId ?? null,
        };
      })}
      organizations={organizations.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        ownerName: org.members[0]?.user.name ?? "—",
        ownerEmail: org.members[0]?.user.email ?? "—",
        createdAt: org.createdAt.toISOString(),
        memberCount: org._count.members,
        pendingInvitations: org._count.invitations,
      }))}
      auditLogs={auditLogs.map((log) => ({
        id: log.id,
        actorEmail: log.actorEmail ?? "system",
        action: log.action,
        targetId: log.targetId ?? "—",
        ipAddress: log.ipAddress ?? "—",
        createdAt: log.createdAt.toISOString(),
      }))}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <AuthenticatedAdmin />
    </Suspense>
  );
}
