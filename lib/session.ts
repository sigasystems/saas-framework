import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { AppError } from "@/core/errors";
import { auth } from "@/lib/auth";
import type { OrganizationPermissions } from "@/lib/auth/permissions";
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

/**
 * Check whether the current user holds the given organization permissions
 * (evaluated via Better Auth, supporting both built-in and custom roles).
 */
export async function hasOrgPermission(
  permissions: OrganizationPermissions,
  organizationId?: string
): Promise<boolean> {
  const requestHeaders = await headers();

  try {
    const result = await auth.api.hasPermission({
      headers: requestHeaders,
      body: {
        ...(organizationId ? { organizationId } : {}),
        permissions,
      },
    });

    return result.success;
  } catch {
    return false;
  }
}

/**
 * Require an authenticated organization context AND the specified Better Auth permissions.
 * Throws `AppError.unauthorized()` or `AppError.forbidden()` on failure.
 */
export async function requireOrgPermission(
  permissions: OrganizationPermissions
): Promise<OrgContext> {
  const context = await requireOrgContext();
  const allowed = await hasOrgPermission(permissions, context.organizationId);

  if (!allowed) {
    throw AppError.forbidden();
  }

  return context;
}
