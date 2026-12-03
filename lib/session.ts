import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppError } from "@/core/errors";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

export type OrgContext = {
  userId: string;
  user: {
    id: string;
    name: string;
    email: string;
    emailVerified: boolean;
    image?: string | null;
  };
  organizationId: string;
  role: string;
};

/**
 * Read the current authenticated session from request headers in Server Components
 * or Server Actions. Returns `null` when unauthenticated.
 */
export async function getServerSession() {
  const requestHeaders = await headers();
  return auth.api.getSession({
    headers: requestHeaders,
  });
}

/**
 * Require a verified server session, redirecting unauthenticated requests to `/login`.
 */
export async function requireServerSession(redirectTo?: string) {
  const session = await getServerSession();

  if (!session) {
    const target = redirectTo ? `/login?redirectTo=${encodeURIComponent(redirectTo)}` : "/login";
    redirect(target);
  }

  return session;
}

const ADMIN_ROLES = new Set(["admin", "superadmin"]);

export function isAdminRole(role?: string | null): boolean {
  return Boolean(role && ADMIN_ROLES.has(role));
}

/**
 * Require a verified server session with an admin/superadmin role.
 * Non-admin users are redirected to `/dashboard`.
 */
export async function requireAdminSession(redirectTo = "/admin") {
  const session = await requireServerSession(redirectTo);

  if (!isAdminRole((session.user as { role?: string | null }).role)) {
    redirect("/dashboard");
  }

  return session;
}

/**
 * Resolve the verified tenant context (`userId`, `organizationId`, `role`) for
 * multi-org users on the server.
 *
 * Never trusts client-supplied `organizationId` — always uses `session.activeOrganizationId`
 * (falling back to the user's earliest membership if none is currently active) and
 * verifies the active `Member` record in PostgreSQL.
 */
export async function requireOrgContext(): Promise<OrgContext> {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session) {
    throw AppError.unauthorized();
  }

  let organizationId = session.session.activeOrganizationId ?? null;

  if (!organizationId) {
    const firstMembership = await prisma.member.findFirst({
      where: { userId: session.user.id },
      orderBy: { createdAt: "asc" },
      select: { organizationId: true, role: true },
    });

    if (!firstMembership) {
      throw AppError.forbidden("Create or join an organization to access this resource");
    }

    organizationId = firstMembership.organizationId;

    await auth.api.setActiveOrganization({
      headers: requestHeaders,
      body: { organizationId },
    });

    return {
      userId: session.user.id,
      user: session.user,
      organizationId,
      role: firstMembership.role,
    };
  }

  const membership = await prisma.member.findFirst({
    where: {
      userId: session.user.id,
      organizationId,
    },
    select: { role: true },
  });

  if (!membership) {
    throw AppError.forbidden("You are not a member of the active organization");
  }

  return {
    userId: session.user.id,
    user: session.user,
    organizationId,
    role: membership.role,
  };
}
