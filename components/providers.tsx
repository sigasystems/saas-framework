"use client";

import { type ReactNode, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { adminPlugin } from "@better-auth-ui/core/plugins/admin";
import { QueryClientProvider } from "@tanstack/react-query";

import { ADMIN_ROLE_KEYS, PLATFORM_ROLE_OPTIONS } from "@/lib/auth/admin-permissions";
import { organizationPlugin } from "@/lib/auth/organization-plugin";
import { authClient } from "@/lib/auth-client";
import { getQueryClient } from "@/lib/query-client";

import { AuthProvider } from "./auth/auth-provider";
import { Toaster } from "./ui/sonner";
import { DialogProvider } from "./dialog-provider";

const BASE_PATHS = { auth: "" };
const VIEW_PATHS = {
  auth: {
    signIn: "login",
    signUp: "register",
    forgotPassword: "forgotpass",
    resetPassword: "resetpass",
  },
};
const SOCIAL_PROVIDERS = ["google"];
const EMAIL_AND_PASSWORD = { enabled: true, requireEmailVerification: true };
const AUTH_PLUGINS = [
  adminPlugin({
    adminRoles: [...ADMIN_ROLE_KEYS],
    roles: [...PLATFORM_ROLE_OPTIONS],
    defaultRole: "user",
    impersonationRedirectTo: "/dashboard",
    showIpAddress: true,
  }),
  organizationPlugin(),
];

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = getQueryClient();
  const navigate = useCallback(
    ({ to, replace }: { to: string; replace?: boolean }) => {
      if (replace) {
        router.replace(to);
      } else {
        router.push(to);
      }
    },
    [router]
  );

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        authClient={authClient}
        baseURL={process.env.NEXT_PUBLIC_APP_URL ?? ""}
        basePaths={BASE_PATHS}
        viewPaths={VIEW_PATHS}
        redirectTo="/dashboard"
        socialProviders={SOCIAL_PROVIDERS}
        emailAndPassword={EMAIL_AND_PASSWORD}
        plugins={AUTH_PLUGINS}
        navigate={navigate}
        Link={Link}
      >
        <DialogProvider>{children}</DialogProvider>

        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
