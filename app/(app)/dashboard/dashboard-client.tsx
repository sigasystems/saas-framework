"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { useSignOut } from "@better-auth-ui/react";
import { useActiveOrganization } from "@better-auth-ui/react/plugins/organization";
import {
  ArrowUpRight,
  Building2,
  CheckCircle2,
  LogOut,
  ShieldCheck,
  UserCheck,
  Zap,
} from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { authClient } from "@/lib/auth-client";

type DashboardClientProps = {
  name: string;
  email: string;
  emailVerified: boolean;
};

export function DashboardClient({ name, email, emailVerified }: DashboardClientProps) {
  const router = useRouter();
  const [confirmSignOutOpen, setConfirmSignOutOpen] = useState(false);
  const { data: activeOrganization } = useActiveOrganization(authClient);

  const { mutate: signOut, isPending: isSigningOut } = useSignOut(authClient, {
    onSuccess: () => {
      setConfirmSignOutOpen(false);
      router.replace("/login");
      router.refresh();
    },
  });

  const displayName = name.trim() || email;

  const quickSteps = [
    {
      title: activeOrganization
        ? `Manage ${activeOrganization.name} members`
        : "Create or join an organization",
      description: activeOrganization
        ? "Invite teammates, assign roles, and review pending invitations."
        : "Set up a workspace or accept an invitation to collaborate with your team.",
      href: activeOrganization ? "/organization/people" : "/settings/organizations",
      cta: activeOrganization ? "Manage team" : "Organizations",
    },
    {
      title: "Review security settings",
      description: "Manage your password, active sessions, and linked OAuth accounts.",
      href: "/settings/security",
      cta: "Open security",
    },
  ] as const;

  return (
    <div className="flex flex-col gap-6">
      {/* Welcome Banner */}
      <Card>
        <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <CardTitle className="text-xl sm:text-2xl">Welcome back, {displayName}</CardTitle>
              <Badge variant={emailVerified ? "secondary" : "outline"}>
                {emailVerified ? "Verified" : "Unverified"}
              </Badge>
            </div>
            <CardDescription>
              Signed in as <span className="text-foreground font-medium">{email}</span>
              {activeOrganization ? (
                <>
                  {" "}
                  · Active workspace:{" "}
                  <span className="text-foreground font-medium">{activeOrganization.name}</span>
                </>
              ) : null}
            </CardDescription>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              href="/settings/account"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              Manage account
              <ArrowUpRight data-icon="inline-end" />
            </Link>

            <Button
              variant="outline"
              size="sm"
              processing={isSigningOut}
              onClick={() => {
                setConfirmSignOutOpen(true);
              }}
            >
              {!isSigningOut && <LogOut data-icon="inline-start" />}
              Sign out
            </Button>
          </div>
        </CardHeader>
      </Card>

      <ConfirmDialog
        open={confirmSignOutOpen}
        onOpenChange={setConfirmSignOutOpen}
        title="Sign out of your account?"
        description="You will need to sign in again to access your workspace."
        confirmLabel="Sign out"
        variant="default"
        processing={isSigningOut}
        onConfirm={() => {
          signOut();
        }}
      />

      {/* Summary Metrics */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card size="sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Active Workspace</CardDescription>
              <Building2 className="text-primary size-4" />
            </div>
            <CardTitle className="truncate text-2xl">
              {activeOrganization ? activeOrganization.name : "Personal"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {activeOrganization
                ? "Switch organizations anytime from the sidebar."
                : "Create an organization to invite teammates."}
            </p>
          </CardContent>
        </Card>

        <Card size="sm">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Email Verification</CardDescription>
              <ShieldCheck className="text-primary size-4" />
            </div>
            <CardTitle className="text-2xl">{emailVerified ? "Completed" : "Pending"}</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              {emailVerified
                ? "Your primary email address has been verified."
                : "Verify your email to secure account recovery."}
            </p>
          </CardContent>
        </Card>

        <Card size="sm" className="sm:col-span-2 lg:col-span-1">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardDescription>Account Status</CardDescription>
              <UserCheck className="text-primary size-4" />
            </div>
            <CardTitle className="flex items-center gap-2 text-2xl">
              Active
              <Zap className="text-primary size-4" />
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-xs">
              Encrypted HTTP-only session active on this device.
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Next Steps */}
      <div className="grid gap-4 lg:grid-cols-2">
        {quickSteps.map((item) => (
          <Card key={item.title} size="sm">
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="flex flex-col gap-1">
                <CardTitle className="flex items-center gap-2">
                  <CheckCircle2 className="text-primary size-4 shrink-0" />
                  {item.title}
                </CardTitle>
                <CardDescription>{item.description}</CardDescription>
              </div>
              <Link
                href={item.href}
                className={buttonVariants({
                  variant: "ghost",
                  size: "sm",
                  className: "shrink-0",
                })}
              >
                {item.cta}
                <ArrowUpRight data-icon="inline-end" />
              </Link>
            </CardHeader>
          </Card>
        ))}
      </div>
    </div>
  );
}
