"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

import { type AdminAuthClient, adminPlugin } from "@better-auth-ui/core/plugins/admin";
import {
  type OrganizationAuthClient,
  organizationPlugin,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import { useAdminPermission } from "@better-auth-ui/react/plugins/admin";
import { Building2, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { deletePlatformOrganizationAction } from "@/app/(app)/admin/organizations/actions";
import { AdminOrganizationDialog } from "@/components/admin/admin-organization-dialog";
import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { PlatformOrganizationSummary } from "@/lib/admin";

type AdminOrganizationsProps = {
  organizations: PlatformOrganizationSummary[];
};

/**
 * Searchable Super Admin CRUD directory of all organizations across the platform.
 */
export function AdminOrganizations({ organizations }: AdminOrganizationsProps) {
  const router = useRouter();
  const { authClient } = useAuth<AdminAuthClient & OrganizationAuthClient>();
  const { localization: adminLocalization } = useAuthPlugin(adminPlugin);
  const { localization: orgLocalization } = useAuthPlugin(organizationPlugin);
  const canCreateOrg = useAdminPermission(authClient, { organization: ["create"] });
  const canUpdateOrg = useAdminPermission(authClient, { organization: ["update"] });
  const canDeleteOrg = useAdminPermission(authClient, { organization: ["delete"] });
  const [search, setSearch] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingOrg, setEditingOrg] = useState<PlatformOrganizationSummary | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<PlatformOrganizationSummary | null>(null);
  const [isDeleting, startDeleteTransition] = useTransition();
  const allowCreate = canCreateOrg.data?.success === true;
  const allowUpdate = canUpdateOrg.data?.success === true;
  const allowDelete = canDeleteOrg.data?.success === true;
  const hasRowActions = allowUpdate || allowDelete;

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return organizations;

    return organizations.filter(
      (org) =>
        org.name.toLowerCase().includes(query) ||
        org.slug.toLowerCase().includes(query) ||
        org.owners.some(
          (owner) =>
            owner.email.toLowerCase().includes(query) || owner.name.toLowerCase().includes(query)
        )
    );
  }, [organizations, search]);

  function openCreateDialog() {
    setEditingOrg(null);
    setEditorOpen(true);
  }

  function openEditDialog(org: PlatformOrganizationSummary) {
    setEditingOrg(org);
    setEditorOpen(true);
  }

  function handleConfirmDelete() {
    if (!deletingOrg) return;

    startDeleteTransition(async () => {
      const result = await deletePlatformOrganizationAction({
        organizationId: deletingOrg.id,
      });

      if (!result.success) {
        toast.error(result.error);
        return;
      }

      toast.success(orgLocalization.organizationDeleted);
      setDeletingOrg(null);
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">
            {orgLocalization.organizations} ({organizations.length})
          </h2>
          <p className="text-muted-foreground text-xs">
            All workspaces provisioned across the platform with ownership and RBAC counts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <InputGroup className="min-w-0 sm:w-64">
            <InputGroupInput
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search organizations or owners..."
              aria-label="Search organizations"
            />
            <InputGroupAddon>
              <Search className="text-muted-foreground" />
            </InputGroupAddon>
          </InputGroup>

          {allowCreate && (
            <Button type="button" size="sm" onClick={openCreateDialog}>
              <Plus className="size-3.5" />
              {orgLocalization.createOrganization}
            </Button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-8">
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <Building2 />
              </EmptyMedia>
              <EmptyTitle>{orgLocalization.noOrganizations}</EmptyTitle>
              <EmptyDescription>
                {organizations.length === 0
                  ? orgLocalization.organizationsDescription
                  : "Try a different search term."}
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </Card>
      ) : (
        <Card className="p-0">
          <Table aria-label="Platform organizations">
            <TableHeader>
              <TableRow>
                <TableHead>{orgLocalization.organization}</TableHead>
                <TableHead>{orgLocalization.owner}(s)</TableHead>
                <TableHead>{orgLocalization.members}</TableHead>
                <TableHead>Custom Roles</TableHead>
                <TableHead>{orgLocalization.invitations}</TableHead>
                <TableHead>{adminLocalization.created}</TableHead>
                {hasRowActions && (
                  <TableHead className="text-right">{orgLocalization.actions}</TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((org) => (
                <TableRow key={org.id}>
                  <TableCell>
                    <div className="flex items-center gap-2.5">
                      <OrganizationLogo
                        organization={{
                          id: org.id,
                          name: org.name,
                          slug: org.slug,
                          logo: org.logo,
                        }}
                        size="sm"
                      />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium">{org.name}</p>
                        <p className="text-muted-foreground truncate font-mono text-xs">
                          {org.slug}
                        </p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {org.owners.length > 0 ? (
                      <div className="flex flex-col gap-0.5">
                        {org.owners.map((owner) => (
                          <span key={owner.id} className="text-xs">
                            {owner.name || owner.email}{" "}
                            <span className="text-muted-foreground">({owner.email})</span>
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span className="text-muted-foreground text-xs">—</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="secondary">{org.memberCount}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">{org.customRoleCount}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs tabular-nums">
                    {org.invitationCount}
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs whitespace-nowrap tabular-nums">
                    {new Date(org.createdAt).toLocaleDateString()}
                  </TableCell>
                  {hasRowActions && (
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-1">
                        {allowUpdate && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={`Edit ${org.name}`}
                            onClick={() => openEditDialog(org)}
                          >
                            <Pencil className="size-3.5" />
                          </Button>
                        )}
                        {allowDelete && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            className="text-destructive hover:text-destructive"
                            aria-label={`Delete ${org.name}`}
                            onClick={() => setDeletingOrg(org)}
                          >
                            <Trash2 className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  )}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      <AdminOrganizationDialog
        open={editorOpen}
        onOpenChange={(nextOpen) => {
          setEditorOpen(nextOpen);
          if (!nextOpen) setEditingOrg(null);
        }}
        organization={editingOrg}
      />

      <ConfirmDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeletingOrg(null);
        }}
        title={orgLocalization.deleteOrganization}
        description={
          deletingOrg
            ? `${deletingOrg.name} (${deletingOrg.slug}): ${orgLocalization.deleteOrganizationDescription}`
            : orgLocalization.deleteOrganizationDescription
        }
        confirmLabel={orgLocalization.deleteOrganization}
        cancelLabel={adminLocalization.cancel}
        processing={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
