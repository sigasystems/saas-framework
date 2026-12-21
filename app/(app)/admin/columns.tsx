import type { AdminOrganizationRow, AdminSubscriptionRow } from "@/app/(app)/admin/types";
import { Badge } from "@/components/ui/badge";
import type { DataTableColumn } from "@/components/ui/data-table";

export const organizationColumns: DataTableColumn<AdminOrganizationRow>[] = [
  {
    id: "name",
    header: "Organization",
    sortable: true,
    accessor: (row) => `${row.name} ${row.slug}`,
    cell: (row) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.name}</span>
        <span className="text-muted-foreground text-xs">{row.slug}</span>
      </div>
    ),
  },
  {
    id: "owner",
    header: "Owner",
    sortable: true,
    accessor: (row) => `${row.ownerName} ${row.ownerEmail}`,
    cell: (row) => (
      <div className="flex flex-col">
        <span className="text-sm">{row.ownerName}</span>
        <span className="text-muted-foreground text-xs">{row.ownerEmail}</span>
      </div>
    ),
  },
  {
    id: "memberCount",
    header: "Members",
    sortable: true,
    accessor: (row) => row.memberCount,
    cell: (row) => row.memberCount,
  },
  {
    id: "pendingInvitations",
    header: "Pending Invites",
    sortable: true,
    accessor: (row) => row.pendingInvitations,
    cell: (row) => row.pendingInvitations,
  },
  {
    id: "createdAt",
    header: "Created",
    sortable: true,
    accessor: (row) => row.createdAt,
    cell: (row) => (
      <span className="text-muted-foreground text-xs">
        {new Date(row.createdAt).toLocaleDateString()}
      </span>
    ),
  },
];

export const subscriptionColumns: DataTableColumn<AdminSubscriptionRow>[] = [
  {
    id: "owner",
    header: "Customer / Workspace",
    sortable: true,
    accessor: (row) => `${row.ownerLabel} ${row.ownerType} ${row.referenceId}`,
    cell: (row) => (
      <div className="flex flex-col">
        <span className="font-medium">{row.ownerLabel}</span>
        <span className="text-muted-foreground text-xs">
          {row.ownerType} · <span className="font-mono">{row.referenceId}</span>
        </span>
      </div>
    ),
  },
  {
    id: "plan",
    header: "Plan",
    sortable: true,
    accessor: (row) => row.plan,
    cell: (row) => <span className="font-medium capitalize">{row.plan}</span>,
  },
  {
    id: "status",
    header: "Status",
    sortable: true,
    accessor: (row) => row.status,
    cell: (row) => (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge
          variant={row.status === "active" || row.status === "trialing" ? "default" : "secondary"}
        >
          {row.status}
        </Badge>
        {row.cancelAtPeriodEnd && <Badge variant="outline">Cancels at period end</Badge>}
      </div>
    ),
  },
  {
    id: "seats",
    header: "Seats & Interval",
    sortable: true,
    accessor: (row) => row.seats ?? 1,
    cell: (row) => (
      <span className="text-sm">
        {row.seats ?? 1} seat{row.seats === 1 || !row.seats ? "" : "s"}
        {row.billingInterval ? ` · ${row.billingInterval}` : ""}
      </span>
    ),
  },
  {
    id: "periodEnd",
    header: "Current Period",
    sortable: true,
    accessor: (row) => row.periodEnd ?? "",
    cell: (row) => (
      <div className="text-muted-foreground text-xs">
        <div>
          {row.periodStart ? new Date(row.periodStart).toLocaleDateString() : "—"} →{" "}
          {row.periodEnd ? new Date(row.periodEnd).toLocaleDateString() : "—"}
        </div>
        {row.trialEnd && <div>Trial ends: {new Date(row.trialEnd).toLocaleDateString()}</div>}
      </div>
    ),
  },
  {
    id: "stripeId",
    header: "Stripe IDs",
    accessor: (row) => `${row.stripeSubscriptionId ?? ""} ${row.stripeCustomerId ?? ""}`,
    cell: (row) => (
      <div className="text-muted-foreground font-mono text-xs">
        <div>{row.stripeSubscriptionId ?? "—"}</div>
        {row.stripeCustomerId && <div>{row.stripeCustomerId}</div>}
      </div>
    ),
  },
];
