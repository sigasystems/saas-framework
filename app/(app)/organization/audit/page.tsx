import { Suspense } from "react";
import { redirect } from "next/navigation";

import { AuditLogTable } from "@/components/audit-log-table";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Spinner } from "@/components/ui/spinner";
import { requireOrgContext } from "@/lib/session";
import { getTenantDb } from "@/lib/tenant-db";

async function OrganizationAuditContent() {
  const org = await requireOrgContext();

  if (org.role !== "owner" && org.role !== "admin") {
    redirect("/organization/people");
  }

  const db = getTenantDb(org.organizationId);
  const logs = await db.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      actorEmail: true,
      action: true,
      targetId: true,
      ipAddress: true,
      createdAt: true,
    },
  });

  return (
    <div className="mx-auto w-full max-w-4xl">
      <Card>
        <CardHeader>
          <CardTitle>Organization Audit Log</CardTitle>
          <CardDescription>
            Recent member, role, invitation, and workspace security events for this organization.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AuditLogTable
            logs={logs.map((log) => ({
              id: log.id,
              actorEmail: log.actorEmail ?? "system",
              action: log.action,
              targetId: log.targetId ?? "—",
              ipAddress: log.ipAddress ?? "—",
              createdAt: log.createdAt.toISOString(),
            }))}
            emptyMessage="No organization audit events recorded yet."
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function OrganizationAuditPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Spinner className="size-6" />
        </div>
      }
    >
      <OrganizationAuditContent />
    </Suspense>
  );
}
