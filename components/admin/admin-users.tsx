"use client";

import { useState } from "react";

import {
  type AdminAuthClient,
  type AdminListUsersParams,
  adminPlugin,
} from "@better-auth-ui/core/plugins/admin";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import { useAdminPermission, useAdminUsers } from "@better-auth-ui/react/plugins/admin";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Search,
  Settings2,
  ShieldAlert,
  Users,
} from "lucide-react";

import { UserView } from "@/components/auth/user/user-view";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { PLATFORM_ROLE_LABELS, type PlatformRole } from "@/lib/auth/admin-permissions";

import { AdminCreateUserDialog } from "./admin-create-user-dialog";
import { AdminUserDialog } from "./admin-user-dialog";

type SortKey = "newest" | "oldest" | "name_asc" | "name_desc";

function formatRoleBadges(roleValue: string | null | undefined): string[] {
  if (!roleValue) return [PLATFORM_ROLE_LABELS.user];
  return roleValue
    .split(",")
    .map((entry) => entry.trim())
    .filter(Boolean)
    .map((entry) => PLATFORM_ROLE_LABELS[entry as PlatformRole] ?? entry);
}

/**
 * Super Admin user management table powered by Better Auth `admin.listUsers`
 * with server-side search, filtering, sorting, pagination, creation, and inspection.
 */
export function AdminUsers() {
  const { authClient } = useAuth<AdminAuthClient>();
  const { localization, pageSize, roles } = useAuthPlugin(adminPlugin);

  const [searchValue, setSearchValue] = useState("");
  const [searchField, setSearchField] = useState<"email" | "name">("email");
  const [searchOperator, setSearchOperator] = useState<"contains" | "starts_with" | "ends_with">(
    "contains"
  );
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "banned">("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [sortKey, setSortKey] = useState<SortKey>("newest");
  const [pageIndex, setPageIndex] = useState(0);

  const [createOpen, setCreateOpen] = useState(false);
  const [inspectedUserId, setInspectedUserId] = useState<string | null>(null);

  const canCreateUser = useAdminPermission(authClient, { user: ["create"] });

  const sortConfig: Record<SortKey, { sortBy: string; sortDirection: "asc" | "desc" }> = {
    newest: { sortBy: "createdAt", sortDirection: "desc" },
    oldest: { sortBy: "createdAt", sortDirection: "asc" },
    name_asc: { sortBy: "name", sortDirection: "asc" },
    name_desc: { sortBy: "name", sortDirection: "desc" },
  };

  const trimmedSearch = searchValue.trim();

  const filterParams: Partial<AdminListUsersParams> =
    statusFilter !== "all"
      ? {
          filterField: "banned",
          filterValue: statusFilter === "banned",
          filterOperator: "eq",
        }
      : roleFilter !== "all"
        ? {
            filterField: "role",
            filterValue: roleFilter,
            filterOperator: "contains",
          }
        : {};

  const usersQuery = useAdminUsers(authClient, {
    params: {
      limit: pageSize,
      offset: pageIndex * pageSize,
      ...sortConfig[sortKey],
      ...(trimmedSearch
        ? {
            searchValue: trimmedSearch,
            searchField,
            searchOperator,
          }
        : {}),
      ...filterParams,
    },
  });

  const users = usersQuery.data?.users ?? [];
  const total = usersQuery.data?.total ?? 0;
  const from = total === 0 ? 0 : pageIndex * pageSize + 1;
  const to = Math.min(total, (pageIndex + 1) * pageSize);
  const hasPrevious = pageIndex > 0;
  const hasNext = (pageIndex + 1) * pageSize < total;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">{localization.users}</h2>
          <p className="text-muted-foreground text-xs">{localization.usersDescription}</p>
        </div>

        {(canCreateUser.isPending || canCreateUser.data?.success) && (
          <Button
            type="button"
            size="sm"
            disabled={canCreateUser.isPending}
            onClick={() => setCreateOpen(true)}
          >
            <Plus className="size-4" />
            {localization.createUser}
          </Button>
        )}
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <InputGroup className="min-w-0 sm:w-60">
          <InputGroupInput
            type="search"
            value={searchValue}
            onChange={(event) => {
              setSearchValue(event.target.value);
              setPageIndex(0);
            }}
            placeholder={
              searchField === "email" ? localization.searchByEmail : localization.searchByName
            }
            aria-label={localization.search}
          />
          <InputGroupAddon>
            <Search className="text-muted-foreground" />
          </InputGroupAddon>
        </InputGroup>

        <Select
          value={searchField}
          onValueChange={(value) => {
            if (value === "email" || value === "name") {
              setSearchField(value);
              setPageIndex(0);
            }
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="email">{localization.email}</SelectItem>
            <SelectItem value="name">{localization.name}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={searchOperator}
          onValueChange={(value) => {
            if (value === "contains" || value === "starts_with" || value === "ends_with") {
              setSearchOperator(value);
              setPageIndex(0);
            }
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="contains">{localization.searchContains}</SelectItem>
            <SelectItem value="starts_with">{localization.startsWith}</SelectItem>
            <SelectItem value="ends_with">{localization.endsWith}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={statusFilter}
          onValueChange={(value) => {
            if (value === "all" || value === "active" || value === "banned") {
              setStatusFilter(value);
              if (value !== "all") setRoleFilter("all");
              setPageIndex(0);
            }
          }}
        >
          <SelectTrigger className="w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{localization.filterAllStatuses}</SelectItem>
            <SelectItem value="active">{localization.active}</SelectItem>
            <SelectItem value="banned">{localization.banned}</SelectItem>
          </SelectContent>
        </Select>

        <Select
          value={roleFilter}
          onValueChange={(value) => {
            if (value) {
              setRoleFilter(value);
              if (value !== "all") setStatusFilter("all");
              setPageIndex(0);
            }
          }}
        >
          <SelectTrigger className="w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All roles</SelectItem>
            {roles.map((roleKey) => (
              <SelectItem key={roleKey} value={roleKey}>
                {PLATFORM_ROLE_LABELS[roleKey as PlatformRole] ?? roleKey}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={sortKey}
          onValueChange={(value) => {
            if (
              value === "newest" ||
              value === "oldest" ||
              value === "name_asc" ||
              value === "name_desc"
            ) {
              setSortKey(value);
              setPageIndex(0);
            }
          }}
        >
          <SelectTrigger className="ms-auto w-36">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="newest">{localization.sortNewest}</SelectItem>
            <SelectItem value="oldest">{localization.sortOldest}</SelectItem>
            <SelectItem value="name_asc">{localization.sortNameAscending}</SelectItem>
            <SelectItem value="name_desc">{localization.sortNameDescending}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Table / Loading / Error / Empty */}
      {usersQuery.isError ? (
        <Card className="p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <ShieldAlert />
              </EmptyMedia>
              <EmptyTitle>{localization.loadUsersError}</EmptyTitle>
              <EmptyDescription>{localization.loadUsersErrorDescription}</EmptyDescription>
            </EmptyHeader>
            <Button type="button" variant="outline" size="sm" onClick={() => usersQuery.refetch()}>
              {localization.retry}
            </Button>
          </Empty>
        </Card>
      ) : usersQuery.isPending ? (
        <Card className="p-4">
          <div className="flex flex-col gap-3">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-11 w-full rounded-md" />
            ))}
          </div>
        </Card>
      ) : users.length === 0 ? (
        <Card className="p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Users />
              </EmptyMedia>
              <EmptyTitle>{localization.noUsers}</EmptyTitle>
              <EmptyDescription>{localization.noUsersDescription}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <Card className="p-0">
          <Table aria-label={localization.users}>
            <TableHeader>
              <TableRow>
                <TableHead>{localization.name}</TableHead>
                <TableHead>{localization.role}</TableHead>
                <TableHead>{localization.emailVerified}</TableHead>
                <TableHead>{localization.status}</TableHead>
                <TableHead>{localization.created}</TableHead>
                <TableHead className="text-end">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => (
                <TableRow key={user.id}>
                  <TableCell>
                    <UserView user={user} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {formatRoleBadges(user.role).map((label) => (
                        <Badge
                          key={label}
                          variant={
                            label === PLATFORM_ROLE_LABELS.superadmin ||
                            label === PLATFORM_ROLE_LABELS.admin
                              ? "default"
                              : "secondary"
                          }
                        >
                          {label}
                        </Badge>
                      ))}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.emailVerified ? "secondary" : "outline"}>
                      {user.emailVerified ? "Verified" : "Unverified"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={user.banned ? "destructive" : "secondary"}>
                      {user.banned ? localization.banned : localization.active}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                    {new Date(user.createdAt).toLocaleDateString()}
                  </TableCell>
                  <TableCell className="text-end">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setInspectedUserId(user.id)}
                    >
                      <Settings2 className="size-3.5" />
                      Manage
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Pagination */}
      {total > 0 && (
        <div className="flex items-center justify-between text-xs">
          <p className="text-muted-foreground tabular-nums">
            {localization.usersPaginationRange
              .replace("{{from}}", String(from))
              .replace("{{to}}", String(to))
              .replace("{{total}}", String(total))}
          </p>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasPrevious}
              onClick={() => setPageIndex((current) => Math.max(0, current - 1))}
            >
              <ChevronLeft className="size-3.5" />
              {localization.previousPage}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!hasNext}
              onClick={() => setPageIndex((current) => current + 1)}
            >
              {localization.nextPage}
              <ChevronRight className="size-3.5" />
            </Button>
          </div>
        </div>
      )}

      <AdminCreateUserDialog open={createOpen} onOpenChange={setCreateOpen} />
      <AdminUserDialog
        userId={inspectedUserId}
        open={inspectedUserId !== null}
        onOpenChange={(open) => {
          if (!open) setInspectedUserId(null);
        }}
      />
    </div>
  );
}
