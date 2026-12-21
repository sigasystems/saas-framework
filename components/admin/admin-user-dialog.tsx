"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import { validateEmailAddress, validateStringLength } from "@better-auth-ui/core";
import {
  type AdminAuthClient,
  adminPlugin,
  isAdminTarget,
} from "@better-auth-ui/core/plugins/admin";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import {
  useAdminPermission,
  useAdminUser,
  useAdminUserSessions,
  useBanAdminUser,
  useImpersonateAdminUser,
  useRemoveAdminUser,
  useRevokeAdminUserSession,
  useRevokeAdminUserSessions,
  useSetAdminUserPassword,
  useSetAdminUserRole,
  useUnbanAdminUser,
  useUpdateAdminUser,
} from "@better-auth-ui/react/plugins/admin";
import { useQueryClient } from "@tanstack/react-query";
import {
  Ban,
  Check,
  Copy,
  KeyRound,
  LogIn,
  ShieldCheck,
  Trash2,
  UserCheck,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";

import { isAuthFormFieldInvalid, useAuthForm } from "@/components/auth/auth-form";
import { UserAvatar } from "@/components/auth/user/user-avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Spinner } from "@/components/ui/spinner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PLATFORM_ROLE_LABELS, type PlatformRole } from "@/lib/auth/admin-permissions";
import { resetOrganizationCaches } from "@/lib/auth/organization-scope";

type AdminUserDialogProps = {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

function parseRoleList(roleValue: string | null | undefined): string[] {
  if (!roleValue) return [];
  return roleValue
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean);
}

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

const updateUserDefaultFeedback = "Could not update user";

type AdminUserRecord = NonNullable<ReturnType<typeof useAdminUser>["data"]>;

/**
 * Super Admin inspector and management dialog for a single user:
 * profile editing, platform role assignment, password reset, session revocation,
 * ban/unban, impersonation, and account deletion.
 */
export function AdminUserDialog({ userId, open, onOpenChange }: AdminUserDialogProps) {
  const { authClient } = useAuth<AdminAuthClient>();
  const { localization } = useAuthPlugin(adminPlugin);
  const userQuery = useAdminUser(authClient, userId ?? undefined, {
    enabled: open && Boolean(userId),
  });
  const user = userQuery.data;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{localization.userDetails}</DialogTitle>
          <DialogDescription>{user ? user.email : localization.usersDescription}</DialogDescription>
        </DialogHeader>

        {userQuery.isPending || !open || !user ? (
          <div className="flex min-h-40 items-center justify-center">
            <Spinner className="size-6" />
          </div>
        ) : (
          <AdminUserDialogBody key={user.id} user={user} onOpenChange={onOpenChange} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AdminUserDialogBody({
  user,
  onOpenChange,
}: {
  user: AdminUserRecord;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { authClient, localization: authLocalization } = useAuth<AdminAuthClient>();
  const { adminRoles, adminUserIds, impersonationRedirectTo, localization, roles, showIpAddress } =
    useAuthPlugin(adminPlugin);
  const { data: session } = useSession(authClient);

  const [copiedId, setCopiedId] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [banReason, setBanReason] = useState("");
  const [banDays, setBanDays] = useState("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>(() => parseRoleList(user.role));

  const sessionsQuery = useAdminUserSessions(authClient, user.id);

  const canUpdateUser = useAdminPermission(authClient, { user: ["update"] });
  const canSetRole = useAdminPermission(authClient, { user: ["set-role"] });
  const canSetPassword = useAdminPermission(authClient, { user: ["set-password"] });
  const canBan = useAdminPermission(authClient, { user: ["ban"] });
  const canDelete = useAdminPermission(authClient, { user: ["delete"] });
  const canImpersonate = useAdminPermission(authClient, { user: ["impersonate"] });
  const canImpersonateAdmins = useAdminPermission(authClient, { user: ["impersonate-admins"] });
  const canListSessions = useAdminPermission(authClient, { session: ["list"] });
  const canRevokeSession = useAdminPermission(authClient, { session: ["revoke"] });

  const isSelf = session?.user.id === user.id;
  const targetIsAdmin = isAdminTarget(user, adminRoles, adminUserIds);
  const impersonateAllowed =
    !isSelf &&
    !user.banned &&
    canImpersonate.data?.success === true &&
    (!targetIsAdmin || canImpersonateAdmins.data?.success === true);

  const updateUser = useUpdateAdminUser(authClient);
  const setUserRole = useSetAdminUserRole(authClient);
  const setUserPassword = useSetAdminUserPassword(authClient);
  const banUser = useBanAdminUser(authClient);
  const unbanUser = useUnbanAdminUser(authClient);
  const revokeSession = useRevokeAdminUserSession(authClient, user.id);
  const revokeAllSessions = useRevokeAdminUserSessions(authClient, user.id);
  const impersonateUser = useImpersonateAdminUser(authClient);
  const removeUser = useRemoveAdminUser(authClient);

  const profileForm = useAuthForm({
    defaultValues: {
      name: user.name ?? "",
      email: user.email ?? "",
    },
    onSubmit: async ({ value }) => {
      if (!canUpdateUser.data?.success) return;
      try {
        await updateUser.mutateAsync({
          userId: user.id,
          data: {
            name: value.name.trim(),
            email: value.email.trim().toLowerCase(),
          },
        });
        toast.success("User profile updated");
      } catch (error) {
        toast.error(getErrorMessage(error, updateUserDefaultFeedback));
      }
    },
  });

  const passwordForm = useAuthForm({
    defaultValues: { newPassword: "" },
    onSubmit: async ({ value }) => {
      if (!canSetPassword.data?.success) return;
      try {
        await setUserPassword.mutateAsync({
          userId: user.id,
          newPassword: value.newPassword,
        });
        passwordForm.reset({ newPassword: "" });
        toast.success("Password updated");
      } catch (error) {
        toast.error(getErrorMessage(error, "Could not update password"));
      }
    },
  });

  function copyUserId() {
    void navigator.clipboard.writeText(user.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  }

  function toggleRole(roleKey: string, checked: boolean) {
    setSelectedRoles((current) => {
      if (checked) {
        return current.includes(roleKey) ? current : [...current, roleKey];
      }
      if (current.length <= 1) return current;
      return current.filter((entry) => entry !== roleKey);
    });
  }

  return (
    <>
      <div className="flex flex-col gap-5">
        {/* Summary Header */}
        <div className="border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
          <div className="flex min-w-0 items-center gap-3">
            <UserAvatar user={user} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="truncate text-sm font-semibold">{user.name || user.email}</p>
                <Badge variant={user.banned ? "destructive" : "secondary"}>
                  {user.banned ? localization.banned : localization.active}
                </Badge>
                {user.emailVerified && (
                  <Badge variant="outline">{localization.emailVerified}</Badge>
                )}
              </div>
              <p className="text-muted-foreground truncate text-xs">{user.email}</p>
            </div>
          </div>

          <Button type="button" variant="outline" size="sm" onClick={copyUserId}>
            {copiedId ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
            {copiedId ? "Copied" : localization.copyUserId}
          </Button>
        </div>

        {user.banned && (
          <div className="border-destructive/30 bg-destructive/10 text-destructive rounded-lg border p-3 text-xs">
            <p className="font-medium">
              {localization.banReason}: {user.banReason || "No reason provided"}
            </p>
            {user.banExpires && (
              <p className="mt-1">
                {localization.banExpires}: {new Date(user.banExpires).toLocaleString()}
              </p>
            )}
          </div>
        )}

        <Tabs defaultValue="profile" className="w-full gap-4">
          <TabsList>
            <TabsTrigger value="profile">{localization.profileAndAccess}</TabsTrigger>
            <TabsTrigger value="security">{localization.security}</TabsTrigger>
            <TabsTrigger value="danger">{localization.dangerZone}</TabsTrigger>
          </TabsList>

          {/* Profile & Platform Roles */}
          <TabsContent value="profile" className="flex flex-col gap-5">
            <profileForm.AppForm>
              <profileForm.AuthFormRoot className="flex flex-col gap-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <profileForm.AppField
                    name="name"
                    validators={{
                      onChange: ({ value }) =>
                        validateStringLength(value, {
                          requiredMessage: authLocalization.auth.fieldRequired,
                          trim: true,
                        }),
                    }}
                  >
                    {(field) => {
                      const isInvalid = isAuthFormFieldInvalid(field.state.meta);
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="admin-edit-name">{localization.name}</FieldLabel>
                          <Input
                            id="admin-edit-name"
                            value={field.state.value}
                            disabled={updateUser.isPending || !canUpdateUser.data?.success}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            aria-invalid={isInvalid}
                          />
                          <field.AuthFormFieldError />
                        </Field>
                      );
                    }}
                  </profileForm.AppField>

                  <profileForm.AppField
                    name="email"
                    validators={{
                      onChange: ({ value }) =>
                        validateEmailAddress(value, {
                          invalidMessage: authLocalization.auth.invalidEmail,
                          requiredMessage: authLocalization.auth.fieldRequired,
                        }),
                    }}
                  >
                    {(field) => {
                      const isInvalid = isAuthFormFieldInvalid(field.state.meta);
                      return (
                        <Field data-invalid={isInvalid}>
                          <FieldLabel htmlFor="admin-edit-email">{localization.email}</FieldLabel>
                          <Input
                            id="admin-edit-email"
                            type="email"
                            value={field.state.value}
                            disabled={updateUser.isPending || !canUpdateUser.data?.success}
                            onBlur={field.handleBlur}
                            onChange={(event) => field.handleChange(event.target.value)}
                            aria-invalid={isInvalid}
                          />
                          <field.AuthFormFieldError />
                        </Field>
                      );
                    }}
                  </profileForm.AppField>
                </div>

                {canUpdateUser.data?.success && (
                  <profileForm.AuthFormSubmitButton
                    size="sm"
                    className="w-fit"
                    disabled={updateUser.isPending}
                  >
                    {localization.saveChanges}
                  </profileForm.AuthFormSubmitButton>
                )}
              </profileForm.AuthFormRoot>
            </profileForm.AppForm>

            <Separator />

            <div className="flex flex-col gap-3">
              <div>
                <h3 className="text-sm font-medium">{localization.role}</h3>
                <p className="text-muted-foreground text-xs">
                  Assign platform-wide Better Auth admin roles.
                </p>
              </div>

              <div className="grid gap-2 sm:grid-cols-3">
                {roles.map((roleKey) => {
                  const checked = selectedRoles.includes(roleKey);
                  const disabled =
                    setUserRole.isPending ||
                    !canSetRole.data?.success ||
                    (checked && selectedRoles.length === 1);
                  const inputId = `admin-user-role-${roleKey}`;

                  return (
                    <label
                      key={roleKey}
                      htmlFor={inputId}
                      className="border-border flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm"
                    >
                      <Checkbox
                        id={inputId}
                        checked={checked}
                        disabled={disabled}
                        onCheckedChange={(next) => toggleRole(roleKey, next === true)}
                      />
                      <span>{PLATFORM_ROLE_LABELS[roleKey as PlatformRole] ?? roleKey}</span>
                    </label>
                  );
                })}
              </div>

              {canSetRole.data?.success && (
                <Button
                  type="button"
                  size="sm"
                  className="w-fit"
                  disabled={setUserRole.isPending || selectedRoles.length === 0}
                  onClick={() => {
                    setUserRole.mutate(
                      {
                        userId: user.id,
                        role: selectedRoles as Parameters<typeof setUserRole.mutate>[0]["role"],
                      },
                      {
                        onSuccess: () => toast.success("User role updated"),
                        onError: (error) =>
                          toast.error(getErrorMessage(error, "Could not update role")),
                      }
                    );
                  }}
                >
                  {setUserRole.isPending && <Spinner />}
                  <ShieldCheck className="size-3.5" />
                  {localization.saveRole}
                </Button>
              )}
            </div>
          </TabsContent>

          {/* Password & Sessions */}
          <TabsContent value="security" className="flex flex-col gap-5">
            {canSetPassword.data?.success && (
              <passwordForm.AppForm>
                <passwordForm.AuthFormRoot className="flex flex-col gap-3">
                  <h3 className="text-sm font-medium">{localization.setPassword}</h3>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
                    <passwordForm.AppField
                      name="newPassword"
                      validators={{
                        onChange: ({ value }) =>
                          validateStringLength(value, {
                            minLength: 8,
                            requiredMessage: authLocalization.auth.fieldRequired,
                            minLengthMessage: authLocalization.auth.tooShort.replace(
                              "{{min}}",
                              "8"
                            ),
                          }),
                      }}
                    >
                      {(field) => {
                        const isInvalid = isAuthFormFieldInvalid(field.state.meta);
                        return (
                          <Field data-invalid={isInvalid} className="flex-1">
                            <FieldLabel htmlFor="admin-new-password">
                              {authLocalization.auth.newPassword}
                            </FieldLabel>
                            <Input
                              id="admin-new-password"
                              type="password"
                              autoComplete="new-password"
                              value={field.state.value}
                              disabled={setUserPassword.isPending}
                              onBlur={field.handleBlur}
                              onChange={(event) => field.handleChange(event.target.value)}
                              aria-invalid={isInvalid}
                            />
                            <field.AuthFormFieldError />
                          </Field>
                        );
                      }}
                    </passwordForm.AppField>

                    <passwordForm.AuthFormSubmitButton
                      size="sm"
                      disabled={setUserPassword.isPending}
                    >
                      <KeyRound className="size-3.5" />
                      {localization.setPassword}
                    </passwordForm.AuthFormSubmitButton>
                  </div>
                </passwordForm.AuthFormRoot>
              </passwordForm.AppForm>
            )}

            <Separator />

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-medium">{localization.sessions}</h3>
                {canRevokeSession.data?.success &&
                  (sessionsQuery.data?.sessions.length ?? 0) > 0 && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={revokeAllSessions.isPending}
                      onClick={() =>
                        revokeAllSessions.mutate(
                          { userId: user.id },
                          {
                            onSuccess: () => toast.success("All sessions revoked"),
                            onError: (error) =>
                              toast.error(getErrorMessage(error, "Could not revoke sessions")),
                          }
                        )
                      }
                    >
                      {revokeAllSessions.isPending && <Spinner />}
                      {localization.revokeAllSessions}
                    </Button>
                  )}
              </div>

              {!canListSessions.data?.success ? (
                <p className="text-muted-foreground text-xs">{localization.accessDenied}</p>
              ) : sessionsQuery.isPending ? (
                <Spinner />
              ) : (sessionsQuery.data?.sessions.length ?? 0) === 0 ? (
                <p className="text-muted-foreground text-sm">{localization.noSessions}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {sessionsQuery.data?.sessions.map((item) => (
                    <Card key={item.id} size="sm">
                      <CardContent className="flex items-center justify-between gap-3 py-2.5">
                        <div className="min-w-0 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="truncate font-medium">
                              {item.userAgent || "Unknown device"}
                            </p>
                            {item.impersonatedBy && <Badge variant="outline">Impersonated</Badge>}
                          </div>
                          <p className="text-muted-foreground mt-0.5">
                            {showIpAddress && item.ipAddress ? `${item.ipAddress} · ` : ""}
                            Expires {new Date(item.expiresAt).toLocaleString()}
                          </p>
                        </div>
                        {canRevokeSession.data?.success && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="text-destructive shrink-0"
                            disabled={revokeSession.isPending}
                            onClick={() =>
                              revokeSession.mutate(
                                { sessionToken: item.token },
                                {
                                  onSuccess: () => toast.success("Session revoked"),
                                  onError: (error) =>
                                    toast.error(getErrorMessage(error, "Could not revoke session")),
                                }
                              )
                            }
                          >
                            <XCircle className="size-3.5" />
                            {localization.revoke}
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>

          {/* Impersonation, Ban/Unban & Delete */}
          <TabsContent value="danger" className="flex flex-col gap-4">
            {impersonateAllowed && (
              <Card size="sm">
                <CardContent className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium">{localization.impersonateUser}</p>
                    <p className="text-muted-foreground text-xs">
                      Start an audited impersonation session as {user.email}.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={impersonateUser.isPending}
                    onClick={() =>
                      impersonateUser.mutate(
                        { userId: user.id },
                        {
                          onSuccess: async () => {
                            await resetOrganizationCaches(queryClient, session?.user.id, null);
                            onOpenChange(false);
                            toast.success(`Now impersonating ${user.email}`);
                            router.push(impersonationRedirectTo ?? "/dashboard");
                            router.refresh();
                          },
                          onError: (error) =>
                            toast.error(getErrorMessage(error, "Could not impersonate user")),
                        }
                      )
                    }
                  >
                    {impersonateUser.isPending ? <Spinner /> : <LogIn className="size-3.5" />}
                    {localization.impersonateUser}
                  </Button>
                </CardContent>
              </Card>
            )}

            {canBan.data?.success && !isSelf && (
              <Card size="sm">
                <CardContent className="flex flex-col gap-3 py-3">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium">
                        {user.banned ? localization.unbanUser : localization.banUser}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        {user.banned
                          ? "Restore sign-in access for this account."
                          : localization.banDurationDescription}
                      </p>
                    </div>

                    {user.banned && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={unbanUser.isPending}
                        onClick={() =>
                          unbanUser.mutate(
                            { userId: user.id },
                            {
                              onSuccess: () => toast.success("User unbanned"),
                              onError: (error) =>
                                toast.error(getErrorMessage(error, "Could not unban user")),
                            }
                          )
                        }
                      >
                        {unbanUser.isPending ? <Spinner /> : <UserCheck className="size-3.5" />}
                        {localization.unbanUser}
                      </Button>
                    )}
                  </div>

                  {!user.banned && (
                    <div className="grid gap-3 sm:grid-cols-[1fr_140px_auto] sm:items-end">
                      <Field>
                        <FieldLabel htmlFor="admin-ban-reason">{localization.banReason}</FieldLabel>
                        <Input
                          id="admin-ban-reason"
                          value={banReason}
                          placeholder="Policy violation"
                          onChange={(event) => setBanReason(event.target.value)}
                        />
                      </Field>
                      <Field>
                        <FieldLabel htmlFor="admin-ban-days">{localization.banDuration}</FieldLabel>
                        <Input
                          id="admin-ban-days"
                          type="number"
                          min={1}
                          value={banDays}
                          placeholder="Permanent"
                          onChange={(event) => setBanDays(event.target.value)}
                        />
                      </Field>
                      <Button
                        type="button"
                        variant="destructive"
                        size="sm"
                        disabled={banUser.isPending}
                        onClick={() => {
                          const parsedDays = Number(banDays);
                          const banExpiresIn =
                            banDays.trim() && Number.isFinite(parsedDays) && parsedDays > 0
                              ? Math.floor(parsedDays * 86400)
                              : undefined;
                          banUser.mutate(
                            {
                              userId: user.id,
                              ...(banReason.trim() ? { banReason: banReason.trim() } : {}),
                              ...(banExpiresIn !== undefined ? { banExpiresIn } : {}),
                            },
                            {
                              onSuccess: () => {
                                setBanReason("");
                                setBanDays("");
                                toast.success("User banned");
                              },
                              onError: (error) =>
                                toast.error(getErrorMessage(error, "Could not ban user")),
                            }
                          );
                        }}
                      >
                        {banUser.isPending ? <Spinner /> : <Ban className="size-3.5" />}
                        {localization.banUser}
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {canDelete.data?.success && !isSelf && (
              <Card size="sm" className="border-destructive/30">
                <CardContent className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-destructive text-sm font-medium">
                      {localization.deleteUser}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      Permanently remove this user, their sessions, and memberships.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    disabled={removeUser.isPending}
                    onClick={() => setConfirmDeleteOpen(true)}
                  >
                    <Trash2 className="size-3.5" />
                    {localization.deleteUser}
                  </Button>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>

      <ConfirmDialog
        open={confirmDeleteOpen}
        onOpenChange={setConfirmDeleteOpen}
        title={localization.deleteUser}
        description={`Permanently delete ${user.email}? This action cannot be undone.`}
        confirmLabel={localization.deleteUser}
        cancelLabel={localization.cancel}
        processing={removeUser.isPending}
        onConfirm={() => {
          removeUser.mutate(
            { userId: user.id },
            {
              onSuccess: () => {
                setConfirmDeleteOpen(false);
                onOpenChange(false);
                toast.success("User deleted");
              },
              onError: (error) => toast.error(getErrorMessage(error, "Could not delete user")),
            }
          );
        }}
      />
    </>
  );
}
