"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";

import { useQuery } from "@tanstack/react-query";
import {
  Ban,
  Building2,
  KeyRound,
  LogOut,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { toast } from "sonner";

import { organizationColumns, subscriptionColumns } from "@/app/(app)/admin/columns";
import type { AdminClientProps, AdminUser } from "@/app/(app)/admin/types";
import { AuditLogTable } from "@/components/audit-log-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Spinner } from "@/components/ui/spinner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useDialog } from "@/hooks/use-dialog";
import { authClient } from "@/lib/auth-client";

const PAGE_SIZE = 10;

function CreateUserForm({ onSuccess, onCancel }: { onSuccess: () => void; onCancel: () => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"user" | "admin" | "superadmin">("user");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);

    const { error } = await authClient.admin.createUser({
      name: name.trim(),
      email: email.trim(),
      password,
      role: role as "user" | "admin",
    });

    setSubmitting(false);

    if (error) {
      toast.error(error.message ?? "Failed to create user");
      return;
    }

    toast.success(`Created user ${email.trim()}`);
    onSuccess();
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-create-name">Full name</Label>
        <Input
          id="admin-create-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Jane Doe"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-create-email">Email</Label>
        <Input
          id="admin-create-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="jane@example.com"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-create-password">Password</Label>
        <Input
          id="admin-create-password"
          type="password"
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Minimum 8 characters"
          required
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="admin-create-role">Role</Label>
        <select
          id="admin-create-role"
          value={role}
          onChange={(e) => setRole(e.target.value as "user" | "admin" | "superadmin")}
          className="border-input bg-background h-9 rounded-md border px-3 text-sm"
        >
          <option value="user">user</option>
          <option value="admin">admin</option>
          <option value="superadmin">superadmin</option>
        </select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
          Cancel
        </Button>
        <Button type="submit" processing={submitting}>
          Create user
        </Button>
      </div>
    </form>
  );
}

export function AdminClient({
  currentUserId,
  ownerUserIds,
  stats,
  organizations,
  subscriptions,
  auditLogs,
}: AdminClientProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const activeTab = searchParams.get("tab") ?? "overview";
  const { confirm, openDialog } = useDialog();

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [ownersOnly, setOwnersOnly] = useState(true);

  const {
    data: usersData,
    isLoading: loadingUsers,
    refetch: refetchUsers,
  } = useQuery({
    queryKey: ["admin-users", search, page],
    queryFn: async () => {
      const { data, error } = await authClient.admin.listUsers({
        query: {
          limit: PAGE_SIZE,
          offset: page * PAGE_SIZE,
          ...(search.trim()
            ? {
                searchValue: search.trim(),
                searchField: "email",
                searchOperator: "contains",
              }
            : {}),
        },
      });
      if (error) {
        toast.error(error.message ?? "Failed to load users");
        throw error;
      }
      return {
        users: (data?.users ?? []) as AdminUser[],
        total: data?.total ?? 0,
      };
    },
  });

  const users = usersData?.users ?? [];
  const totalUsers = usersData?.total ?? stats.totalUsers;
  const visibleUsers = ownersOnly
    ? users.filter(
        (u) => ownerUserIds.includes(u.id) || u.role === "admin" || u.role === "superadmin"
      )
    : users;

  const loadUsers = async () => {
    await refetchUsers();
  };

  const handleOpenCreateUser = () => {
    openDialog({
      title: "Create user",
      description: "Provision a new platform user with an initial role.",
      content: ({ close }) => (
        <CreateUserForm
          onCancel={close}
          onSuccess={() => {
            close();
            void loadUsers();
          }}
        />
      ),
    });
  };

  const handleChangeRole = (user: AdminUser) => {
    const nextRole = user.role === "admin" || user.role === "superadmin" ? "user" : "admin";
    void confirm({
      title: `Change role for ${user.email}?`,
      description: `Update global role from "${user.role ?? "user"}" to "${nextRole}".`,
      confirmLabel: `Set ${nextRole}`,
      variant: "default",
      onConfirm: async () => {
        const { error } = await authClient.admin.setRole({
          userId: user.id,
          role: nextRole,
        });
        if (error) {
          toast.error(error.message ?? "Failed to update role");
          throw error;
        }
        toast.success(`Updated ${user.email} role to ${nextRole}`);
        await loadUsers();
      },
    });
  };

  const handleToggleBan = (user: AdminUser) => {
    if (user.banned) {
      void confirm({
        title: `Unban ${user.email}?`,
        description: "The user will be able to sign in again.",
        confirmLabel: "Unban user",
        variant: "default",
        onConfirm: async () => {
          const { error } = await authClient.admin.unbanUser({ userId: user.id });
          if (error) {
            toast.error(error.message ?? "Failed to unban user");
            throw error;
          }
          toast.success(`Unbanned ${user.email}`);
          await loadUsers();
        },
      });
      return;
    }

    void confirm({
      title: `Ban ${user.email}?`,
      description: "This revokes active sessions and blocks the user from signing in.",
      confirmLabel: "Ban user",
      variant: "destructive",
      onConfirm: async () => {
        const { error } = await authClient.admin.banUser({
          userId: user.id,
          banReason: "Suspended by platform administrator",
        });
        if (error) {
          toast.error(error.message ?? "Failed to ban user");
          throw error;
        }
        toast.success(`Banned ${user.email}`);
        await loadUsers();
      },
    });
  };

  const handleImpersonate = (user: AdminUser) => {
    void confirm({
      title: `Impersonate ${user.email}?`,
      description: "You will view the app as this user until you stop impersonating.",
      confirmLabel: "Impersonate",
      variant: "default",
      onConfirm: async () => {
        const { error } = await authClient.admin.impersonateUser({ userId: user.id });
        if (error) {
          toast.error(error.message ?? "Failed to impersonate user");
          throw error;
        }
        toast.success(`Now impersonating ${user.email}`);
        router.push("/dashboard");
        router.refresh();
      },
    });
  };

  const handleRevokeSessions = (user: AdminUser) => {
    void confirm({
      title: `Revoke all sessions for ${user.email}?`,
      description: "The user will be signed out from every active device.",
      confirmLabel: "Revoke sessions",
      variant: "destructive",
      onConfirm: async () => {
        const { error } = await authClient.admin.revokeUserSessions({ userId: user.id });
        if (error) {
          toast.error(error.message ?? "Failed to revoke sessions");
          throw error;
        }
        toast.success(`Revoked all sessions for ${user.email}`);
      },
    });
  };

  const handleDeleteUser = (user: AdminUser) => {
    void confirm({
      title: `Delete ${user.email}?`,
      description: "This permanently removes the user account and cannot be undone.",
      confirmLabel: "Delete user",
      variant: "destructive",
      onConfirm: async () => {
        const { error } = await authClient.admin.removeUser({ userId: user.id });
        if (error) {
          toast.error(error.message ?? "Failed to delete user");
          throw error;
        }
        toast.success(`Deleted ${user.email}`);
        await loadUsers();
      },
    });
  };

  const totalPages = Math.max(1, Math.ceil(totalUsers / PAGE_SIZE));

  return (
    <Tabs value={activeTab} className="flex flex-col gap-6">
      <TabsContent value="overview" className="space-y-6">
        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Org Owners</CardDescription>
                <UserCheck className="text-primary size-4" />
              </div>
              <CardTitle className="text-2xl">{stats.totalOwners}</CardTitle>
            </CardHeader>
          </Card>

          <Card size="sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Total Users</CardDescription>
                <Users className="text-primary size-4" />
              </div>
              <CardTitle className="text-2xl">{stats.totalUsers}</CardTitle>
            </CardHeader>
          </Card>

          <Card size="sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Organizations</CardDescription>
                <Building2 className="text-primary size-4" />
              </div>
              <CardTitle className="text-2xl">{stats.totalOrganizations}</CardTitle>
            </CardHeader>
          </Card>

          <Card size="sm">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardDescription>Active Sessions</CardDescription>
                <KeyRound className="text-primary size-4" />
              </div>
              <CardTitle className="text-2xl">{stats.activeSessions}</CardTitle>
            </CardHeader>
          </Card>
        </div>
      </TabsContent>

      <TabsContent value="organizations" className="space-y-6">
        {/* Organizations & Owners */}
        <Card>
          <CardHeader>
            <CardTitle>Organizations & Owners</CardTitle>
            <CardDescription>
              Each workspace, the owner who created it, and total users under that organization.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={organizationColumns}
              data={organizations}
              getRowKey={(row) => row.id}
              searchPlaceholder="Search organization or owner..."
              emptyMessage="No organizations created yet."
              pageSize={10}
            />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="users" className="space-y-6">
        {/* Platform Users */}
        <Card>
          <CardHeader className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Platform Users</CardTitle>
              <CardDescription>
                Manage roles, ban status, active sessions, and impersonation.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
                <Input
                  value={search}
                  onChange={(e) => {
                    setPage(0);
                    setSearch(e.target.value);
                  }}
                  placeholder="Search by email..."
                  className="w-56 pl-8"
                />
              </div>
              <Button
                size="sm"
                variant={ownersOnly ? "secondary" : "outline"}
                onClick={() => setOwnersOnly((prev) => !prev)}
              >
                {ownersOnly ? "Owners & Admins" : "All Users"}
              </Button>
              <Button size="sm" onClick={handleOpenCreateUser}>
                <Plus data-icon="inline-start" />
                Create user
              </Button>
            </div>
          </CardHeader>

          <CardContent>
            {loadingUsers ? (
              <div className="flex min-h-40 items-center justify-center">
                <Spinner className="size-6" />
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Platform Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Joined</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visibleUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={5} className="text-muted-foreground py-8 text-center">
                          No users found.
                        </TableCell>
                      </TableRow>
                    ) : (
                      visibleUsers.map((user) => {
                        const isSelf = user.id === currentUserId;
                        return (
                          <TableRow key={user.id}>
                            <TableCell>
                              <div className="flex flex-col">
                                <span className="font-medium">{user.name || "—"}</span>
                                <span className="text-muted-foreground text-xs">{user.email}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex flex-wrap items-center gap-1.5">
                                <Badge
                                  variant={
                                    user.role === "admin" || user.role === "superadmin"
                                      ? "default"
                                      : "secondary"
                                  }
                                >
                                  {user.role ?? "user"}
                                </Badge>
                                {ownerUserIds.includes(user.id) ? (
                                  <Badge variant="outline">Org Owner</Badge>
                                ) : null}
                              </div>
                            </TableCell>
                            <TableCell>
                              {user.banned ? (
                                <Badge variant="destructive">Banned</Badge>
                              ) : user.emailVerified ? (
                                <Badge variant="secondary">Verified</Badge>
                              ) : (
                                <Badge variant="outline">Unverified</Badge>
                              )}
                            </TableCell>
                            <TableCell className="text-muted-foreground text-xs">
                              {new Date(user.createdAt).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex justify-end gap-1">
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Toggle admin role"
                                  disabled={isSelf}
                                  onClick={() => handleChangeRole(user)}
                                >
                                  <UserCog className="size-4" />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Impersonate user"
                                  disabled={isSelf || Boolean(user.banned)}
                                  onClick={() => handleImpersonate(user)}
                                >
                                  <UserCheck className="size-4" />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Revoke sessions"
                                  disabled={isSelf}
                                  onClick={() => handleRevokeSessions(user)}
                                >
                                  <LogOut className="size-4" />
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title={user.banned ? "Unban user" : "Ban user"}
                                  disabled={isSelf}
                                  onClick={() => handleToggleBan(user)}
                                >
                                  {user.banned ? (
                                    <ShieldCheck className="size-4" />
                                  ) : (
                                    <Ban className="size-4" />
                                  )}
                                </Button>
                                <Button
                                  size="icon-sm"
                                  variant="ghost"
                                  title="Delete user"
                                  disabled={isSelf}
                                  onClick={() => handleDeleteUser(user)}
                                >
                                  <Trash2 className="text-destructive size-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>

                <div className="mt-4 flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">
                    Page {page + 1} of {totalPages} ({totalUsers} total)
                  </span>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                    >
                      Previous
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={page + 1 >= totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="subscriptions" className="space-y-6">
        {/* Subscriptions */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Subscriptions</CardTitle>
                <CardDescription>
                  Active, trialing, and canceled Stripe subscriptions across users and workspaces.
                </CardDescription>
              </div>
              <Badge variant="secondary">{stats.activeSubscriptions} active</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <DataTable
              columns={subscriptionColumns}
              data={subscriptions}
              getRowKey={(row) => row.id}
              searchPlaceholder="Search subscriptions by customer, plan, status, or ID..."
              emptyMessage="No subscriptions recorded yet."
            />
          </CardContent>
        </Card>
      </TabsContent>

      <TabsContent value="audit" className="space-y-6">
        {/* Recent Audit Logs */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Audit Logs</CardTitle>
            <CardDescription>
              Latest authentication, organization, and admin security events.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AuditLogTable logs={auditLogs} />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
