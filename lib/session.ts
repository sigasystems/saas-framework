import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "@/lib/auth";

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
