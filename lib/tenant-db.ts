import { AppError } from "@/core/errors";
import { prisma } from "@/lib/db";

/**
 * Models that are strictly scoped to a single `organizationId`.
 * Add any new multi-tenant domain models (e.g. "Post", "Project", "Invoice") here.
 */
const TENANT_SCOPED_MODELS = new Set<string>([
  "AuditLog",
  "Member",
  "Invitation",
  "OrganizationRole",
]);

const READ_WRITE_WHERE_OPS = new Set<string>([
  "findMany",
  "findFirst",
  "findFirstOrThrow",
  "count",
  "aggregate",
  "groupBy",
  "updateMany",
  "deleteMany",
]);

/**
 * Return a tenant-scoped Prisma client that automatically injects `organizationId`
 * into every query and mutation for all tenant-owned models.
 */
export function getTenantDb(organizationId: string) {
  if (!organizationId || !organizationId.trim()) {
    throw AppError.badRequest("organizationId is required for tenant-scoped queries");
  }

  return prisma.$extends({
    query: {
      $allModels: {
        async $allOperations({ model, operation, args, query }) {
          if (!model || !TENANT_SCOPED_MODELS.has(model)) {
            return query(args);
          }

          const nextArgs = (args ?? {}) as Record<string, unknown>;

          if (READ_WRITE_WHERE_OPS.has(operation)) {
            nextArgs.where = {
              ...((nextArgs.where as Record<string, unknown> | undefined) ?? {}),
              organizationId,
            };
          } else if (operation === "create") {
            nextArgs.data = {
              ...((nextArgs.data as Record<string, unknown> | undefined) ?? {}),
              organizationId,
            };
          } else if (operation === "createMany" && Array.isArray(nextArgs.data)) {
            nextArgs.data = nextArgs.data.map((item) => ({
              ...(item as Record<string, unknown>),
              organizationId,
            }));
          }

          return query(nextArgs);
        },
      },
    },
  });
}
