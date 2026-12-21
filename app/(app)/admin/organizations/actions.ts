"use server";

import { revalidatePath } from "next/cache";

import { z } from "zod";

import { AppError } from "@/core/errors";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { requireAdminPermission } from "@/lib/session";

const ORGANIZATION_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const optionalLogoUrlSchema = z
  .string()
  .trim()
  .transform((value) => (value === "" ? null : value))
  .refine(
    (value) => {
      if (value === null) return true;
      try {
        const parsed = new URL(value);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Logo URL must be a valid http(s) URL" }
  );

const organizationProfileShape = {
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug must be at least 2 characters")
    .max(80)
    .regex(ORGANIZATION_SLUG_REGEX, "Slug must use lowercase letters, numbers, and hyphens only"),
  logo: optionalLogoUrlSchema.optional(),
};

const createOrganizationSchema = z.object({
  ...organizationProfileShape,
  ownerEmail: z.string().trim().toLowerCase().email("Enter a valid owner email address"),
});

const updateOrganizationSchema = z.object({
  organizationId: z.string().trim().min(1, "Organization ID is required"),
  ...organizationProfileShape,
});

const deleteOrganizationSchema = z.object({
  organizationId: z.string().trim().min(1, "Organization ID is required"),
});

export type AdminOrganizationActionResult<T = undefined> =
  { success: true; data?: T } | { success: false; error: string };

function resolveActionError(error: unknown, fallback: string): string {
  if (error instanceof AppError) {
    return error.message;
  }
  if (error instanceof Error && error.message) {
    return error.message;
  }
  return fallback;
}

function revalidateOrganizationAdminPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/organizations");
}

/**
 * Create a new platform organization owned by a verified existing user via Better Auth.
 */
export async function createPlatformOrganizationAction(
  input: z.input<typeof createOrganizationSchema>
): Promise<AdminOrganizationActionResult<{ id: string }>> {
  try {
    await requireAdminPermission({ organization: ["create"] });

    const parsed = createOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid organization details",
      };
    }

    const { name, slug, ownerEmail, logo } = parsed.data;

    const owner = await prisma.user.findUnique({
      where: { email: ownerEmail },
      select: { id: true, banned: true },
    });

    if (!owner) {
      return {
        success: false,
        error: `No platform user found with email ${ownerEmail}`,
      };
    }

    if (owner.banned) {
      return {
        success: false,
        error: "Cannot assign a banned user as organization owner",
      };
    }

    const created = await auth.api.createOrganization({
      body: {
        name,
        slug,
        ...(logo ? { logo } : {}),
        userId: owner.id,
        keepCurrentActiveOrganization: true,
      },
    });

    revalidateOrganizationAdminPaths();

    return {
      success: true,
      data: created?.id ? { id: created.id } : undefined,
    };
  } catch (error) {
    return {
      success: false,
      error: resolveActionError(error, "Could not create organization"),
    };
  }
}

/**
 * Update platform organization profile metadata (name, slug, logo).
 */
export async function updatePlatformOrganizationAction(
  input: z.input<typeof updateOrganizationSchema>
): Promise<AdminOrganizationActionResult> {
  try {
    await requireAdminPermission({ organization: ["update"] });

    const parsed = updateOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid organization details",
      };
    }

    const { organizationId, name, slug, logo } = parsed.data;

    const existing = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Organization not found",
      };
    }

    const slugConflict = await prisma.organization.findFirst({
      where: {
        slug,
        NOT: { id: organizationId },
      },
      select: { id: true },
    });

    if (slugConflict) {
      return {
        success: false,
        error: `Slug "${slug}" is already used by another organization`,
      };
    }

    await prisma.organization.update({
      where: { id: organizationId },
      data: {
        name,
        slug,
        ...(logo !== undefined ? { logo } : {}),
      },
    });

    revalidateOrganizationAdminPaths();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: resolveActionError(error, "Could not update organization"),
    };
  }
}

/**
 * Permanently delete an organization across the platform and clear active session pointers.
 */
export async function deletePlatformOrganizationAction(
  input: z.input<typeof deleteOrganizationSchema>
): Promise<AdminOrganizationActionResult> {
  try {
    await requireAdminPermission({ organization: ["delete"] });

    const parsed = deleteOrganizationSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error: parsed.error.issues[0]?.message ?? "Invalid organization ID",
      };
    }

    const { organizationId } = parsed.data;

    const existing = await prisma.organization.findUnique({
      where: { id: organizationId },
      select: { id: true },
    });

    if (!existing) {
      return {
        success: false,
        error: "Organization not found",
      };
    }

    await prisma.$transaction(async (tx) => {
      await tx.session.updateMany({
        where: { activeOrganizationId: organizationId },
        data: { activeOrganizationId: null },
      });

      await tx.organization.delete({
        where: { id: organizationId },
      });
    });

    revalidateOrganizationAdminPaths();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      error: resolveActionError(error, "Could not delete organization"),
    };
  }
}
