"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { QueryClientProvider } from "@tanstack/react-query";

import { organizationPlugin } from "@/lib/auth/organization-plugin";
import { authClient } from "@/lib/auth-client";
import { getQueryClient } from "@/lib/query-client";

import { AuthProvider } from "./auth/auth-provider";
import { Toaster } from "./ui/sonner";
import { DialogProvider } from "./dialog-provider";

export function Providers({ children }: { children: ReactNode }) {
  const router = useRouter();
  const queryClient = getQueryClient();

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider
        authClient={authClient}
        baseURL={process.env.NEXT_PUBLIC_APP_URL ?? ""}
        basePaths={{ auth: "" }}
        viewPaths={{
          auth: {
            signIn: "login",
            signUp: "register",
            forgotPassword: "forgotpass",
            resetPassword: "resetpass",
          },
        }}
        redirectTo="/dashboard"
        socialProviders={["google"]}
        emailAndPassword={{ enabled: true, requireEmailVerification: true }}
        plugins={[
          organizationPlugin({
            dynamicAccessControl: {
              enabled: true,
              permissions: {
                organization: {
                  label: "Organization Settings",
                  actions: {
                    update: "Edit organization",
                    delete: "Delete organization",
                  },
                },
                member: {
                  label: "Team Members",
                  actions: {
                    create: "Add members",
                    update: "Change member roles",
                    delete: "Remove members",
                  },
                },
                invitation: {
                  label: "Invitations",
                  actions: {
                    create: "Send invitations",
                    cancel: "Cancel invitations",
                  },
                },
                ac: {
                  label: "Roles & Permissions",
                  actions: {
                    create: "Create roles",
                    read: "View roles",
                    update: "Edit roles",
                    delete: "Delete roles",
                  },
                },
              },
            },
          }),
        ]}
        navigate={({ to, replace }) => {
          if (replace) {
            router.replace(to);
          } else {
            router.push(to);
          }
        }}
        Link={Link}
      >
        <DialogProvider>{children}</DialogProvider>

        <Toaster />
      </AuthProvider>
    </QueryClientProvider>
  );
}
