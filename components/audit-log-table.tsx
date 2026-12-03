"use client";

import { Badge } from "@/components/ui/badge";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";

export type AuditLogRow = {
  id: string;
  actorEmail: string;
  action: string;
  targetId: string;
  ipAddress: string;
  createdAt: string;
};

const columns: DataTableColumn<AuditLogRow>[] = [
  {
    id: "action",
    header: "Action",
    sortable: true,
    accessor: (row) => row.action,
    cell: (row) => <Badge variant="outline">{row.action}</Badge>,
  },
  {
    id: "actorEmail",
    header: "Actor",
    sortable: true,
    accessor: (row) => row.actorEmail,
    cell: (row) => <span className="text-sm">{row.actorEmail}</span>,
  },
  {
    id: "targetId",
    header: "Target",
    accessor: (row) => row.targetId,
    cell: (row) => <span className="text-muted-foreground text-xs">{row.targetId}</span>,
  },
  {
    id: "ipAddress",
    header: "IP Address",
    accessor: (row) => row.ipAddress,
    cell: (row) => <span className="text-muted-foreground text-xs">{row.ipAddress}</span>,
  },
  {
    id: "createdAt",
    header: "Time",
    sortable: true,
    accessor: (row) => row.createdAt,
    cell: (row) => (
      <span className="text-muted-foreground text-xs">
        {new Date(row.createdAt).toLocaleString()}
      </span>
    ),
  },
];

export function AuditLogTable({
  logs,
  emptyMessage = "No audit events recorded yet.",
}: {
  logs: AuditLogRow[];
  emptyMessage?: string;
}) {
  return (
    <DataTable
      columns={columns}
      data={logs}
      getRowKey={(row) => row.id}
      searchPlaceholder="Search action, actor, or IP..."
      emptyMessage={emptyMessage}
      pageSize={10}
    />
  );
}
