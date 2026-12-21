import { prisma } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";

export type AuditLogInput = {
  actorId?: string | null;
  actorEmail?: string | null;
  organizationId?: string | null;
  action: string;
  targetId?: string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  metadata?: Record<string, unknown> | null;
};

/**
 * Persist a security/audit event without interrupting the caller on failure.
 */
export async function logAudit(input: AuditLogInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        organizationId: input.organizationId ?? null,
        action: input.action,
        targetId: input.targetId ?? null,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        metadata: input.metadata ? JSON.stringify(input.metadata) : null,
      },
    });
  } catch (err) {
    logger.error({ err, action: input.action }, "Failed to write audit log");
  }
}

/**
 * Delete audit logs older than `retentionDays` (defaults to `AUDIT_LOG_RETENTION_DAYS`, 90 days).
 */
export async function pruneAuditLogs(retentionDays?: number): Promise<{
  deletedCount: number;
  retentionDays: number;
}> {
  const days = retentionDays ?? getEnv().AUDIT_LOG_RETENTION_DAYS;
  const cutoff = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

  const result = await prisma.auditLog.deleteMany({
    where: {
      createdAt: { lt: cutoff },
    },
  });

  logger.info(
    { deletedCount: result.count, retentionDays: days, cutoff: cutoff.toISOString() },
    "Pruned expired audit logs"
  );

  return { deletedCount: result.count, retentionDays: days };
}
