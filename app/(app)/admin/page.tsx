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
    organizations,
    auditLogs,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.member.count({ where: { role: "owner" } }),
    prisma.organization.count(),
    prisma.session.count({ where: { expiresAt: { gt: now } } }),
    prisma.invitation.count({ where: { status: "pending", expiresAt: { gt: now } } }),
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
      }}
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
