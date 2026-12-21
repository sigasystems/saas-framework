import { ADMIN_ROLE_KEYS } from "@/lib/auth/admin-permissions";
import { prisma } from "@/lib/db";
import { requireAdminPermission } from "@/lib/session";

export type PlatformOrganizationSummary = {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: string;
  memberCount: number;
  invitationCount: number;
  customRoleCount: number;
  owners: { id: string; name: string; email: string }[];
};

export type AdminPlatformOverview = {
  metrics: {
    totalUsers: number;
    verifiedUsers: number;
    bannedUsers: number;
    adminUsers: number;
    totalOrganizations: number;
    totalMemberships: number;
    activeSessions: number;
    customRoles: number;
  };
  recentOrganizations: PlatformOrganizationSummary[];
};

function mapOrganizationSummary(org: {
  id: string;
  name: string;
  slug: string;
  logo: string | null;
  createdAt: Date;
  _count: { members: number; invitations: number; organizationRoles: number };
  members: { user: { id: string; name: string; email: string } }[];
}): PlatformOrganizationSummary {
  return {
    id: org.id,
    name: org.name,
    slug: org.slug,
    logo: org.logo,
    createdAt: org.createdAt.toISOString(),
    memberCount: org._count.members,
    invitationCount: org._count.invitations,
    customRoleCount: org._count.organizationRoles,
    owners: org.members.map((member) => member.user),
  };
}

/**
 * Load platform-wide metrics and newest organizations for the Super Admin overview.
 * Enforces Better Auth admin permissions on the server before querying Prisma.
 */
export async function getAdminPlatformOverview(): Promise<AdminPlatformOverview> {
  await requireAdminPermission({ user: ["list"] });

  const now = new Date();
  const [
    totalUsers,
    verifiedUsers,
    bannedUsers,
    adminUsers,
    totalOrganizations,
    totalMemberships,
    activeSessions,
    customRoles,
    recentOrganizations,
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { emailVerified: true } }),
    prisma.user.count({ where: { banned: true } }),
    prisma.user.count({
      where: {
        OR: ADMIN_ROLE_KEYS.map((role) => ({ role: { contains: role } })),
      },
    }),
    prisma.organization.count(),
    prisma.member.count(),
    prisma.session.count({ where: { expiresAt: { gt: now } } }),
    prisma.organizationRole.count(),
    prisma.organization.findMany({
      take: 5,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        slug: true,
        logo: true,
        createdAt: true,
        _count: {
          select: {
            members: true,
            invitations: true,
            organizationRoles: true,
          },
        },
        members: {
          where: { role: { contains: "owner" } },
          take: 2,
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
      },
    }),
  ]);

  return {
    metrics: {
      totalUsers,
      verifiedUsers,
      bannedUsers,
      adminUsers,
      totalOrganizations,
      totalMemberships,
      activeSessions,
      customRoles,
    },
    recentOrganizations: recentOrganizations.map(mapOrganizationSummary),
  };
}

/**
 * List organizations across the platform for the Super Admin Organizations directory.
 * Enforces Better Auth admin permissions on the server before querying Prisma.
 */
export async function listPlatformOrganizations(
  limit = 100
): Promise<PlatformOrganizationSummary[]> {
  await requireAdminPermission({ organization: ["list"] });

  const organizations = await prisma.organization.findMany({
    take: Math.min(200, Math.max(1, limit)),
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      slug: true,
      logo: true,
      createdAt: true,
      _count: {
        select: {
          members: true,
          invitations: true,
          organizationRoles: true,
        },
      },
      members: {
        where: { role: { contains: "owner" } },
        take: 2,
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
    },
  });

  return organizations.map(mapOrganizationSummary);
}
