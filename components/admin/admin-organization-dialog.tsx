"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

import {
  validateAbsoluteUrl,
  validateEmailAddress,
  validateStringLength,
} from "@better-auth-ui/core";
import { type AdminAuthClient, adminPlugin } from "@better-auth-ui/core/plugins/admin";
import {
  generateOrganizationSlug,
  type OrganizationAuthClient,
  organizationPlugin,
} from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin, useSession } from "@better-auth-ui/react";
import { Building2, Check, Copy } from "lucide-react";
import { toast } from "sonner";

import {
  createPlatformOrganizationAction,
  updatePlatformOrganizationAction,
} from "@/app/(app)/admin/organizations/actions";
import { isAuthFormFieldInvalid, useAuthForm } from "@/components/auth/auth-form";
import { OrganizationLogo } from "@/components/auth/organization/organization-logo";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import type { PlatformOrganizationSummary } from "@/lib/admin";

const ORGANIZATION_SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

type AdminOrganizationDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  organization: PlatformOrganizationSummary | null;
};

/**
 * Super Admin dialog for creating a new organization or editing an existing organization's profile.
 */
export function AdminOrganizationDialog({
  open,
  onOpenChange,
  organization,
}: AdminOrganizationDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open && (
          <AdminOrganizationDialogBody
            key={organization?.id ?? "create"}
            organization={organization}
            onOpenChange={onOpenChange}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function AdminOrganizationDialogBody({
  organization,
  onOpenChange,
}: {
  organization: PlatformOrganizationSummary | null;
  onOpenChange: (open: boolean) => void;
}) {
  const isEditing = Boolean(organization);
  const router = useRouter();
  const { authClient, localization: authLocalization } = useAuth<
    AdminAuthClient & OrganizationAuthClient
  >();
  const { localization: adminLocalization } = useAuthPlugin(adminPlugin);
  const { localization: orgLocalization } = useAuthPlugin(organizationPlugin);
  const { data: session } = useSession(authClient);

  const [slugTouched, setSlugTouched] = useState(isEditing);
  const [copiedId, setCopiedId] = useState(false);
  const [isPending, setIsPending] = useState(false);

  const form = useAuthForm({
    defaultValues: {
      name: organization?.name ?? "",
      slug: organization?.slug ?? "",
      logo: organization?.logo ?? "",
      ownerEmail: session?.user.email ?? "",
    },
    onSubmit: async ({ value }) => {
      setIsPending(true);
      try {
        const result = organization
          ? await updatePlatformOrganizationAction({
              organizationId: organization.id,
              name: value.name.trim(),
              slug: value.slug.trim().toLowerCase(),
              logo: value.logo.trim(),
            })
          : await createPlatformOrganizationAction({
              name: value.name.trim(),
              slug: value.slug.trim().toLowerCase(),
              ownerEmail: value.ownerEmail.trim().toLowerCase(),
              logo: value.logo.trim(),
            });

        if (!result.success) {
          toast.error(result.error);
          return;
        }

        toast.success(
          organization
            ? orgLocalization.organizationUpdatedSuccess
            : `${orgLocalization.organization} created successfully`
        );
        onOpenChange(false);
        router.refresh();
      } catch (error) {
        toast.error(error instanceof Error && error.message ? error.message : "Operation failed");
      } finally {
        setIsPending(false);
      }
    },
  });

  function copyOrganizationId() {
    if (!organization) return;
    void navigator.clipboard.writeText(organization.id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1500);
  }

  return (
    <form.AppForm>
      <form.AuthFormRoot className="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Building2 className="size-4" />
            {organization
              ? orgLocalization.organizationProfile
              : orgLocalization.createOrganization}
          </DialogTitle>
          <DialogDescription>
            {organization
              ? orgLocalization.organizationsDescription
              : "Provision a new tenant workspace and assign its initial owner."}
          </DialogDescription>
        </DialogHeader>

        {organization && (
          <div className="border-border bg-muted/30 flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <OrganizationLogo
                organization={{
                  id: organization.id,
                  name: organization.name,
                  slug: organization.slug,
                  logo: organization.logo,
                }}
                size="sm"
              />
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">{organization.name}</p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <Badge variant="secondary">
                    {organization.memberCount} {orgLocalization.members.toLowerCase()}
                  </Badge>
                  <Badge variant="outline">{organization.customRoleCount} roles</Badge>
                </div>
              </div>
            </div>

            <Button type="button" variant="outline" size="sm" onClick={copyOrganizationId}>
              {copiedId ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
              {copiedId ? "Copied" : "Copy ID"}
            </Button>
          </div>
        )}

        <div className="flex flex-col gap-4">
          <form.AppField
            name="name"
            validators={{
              onChange: ({ value }) =>
                validateStringLength(value, {
                  minLength: 2,
                  maxLength: 100,
                  requiredMessage: authLocalization.auth.fieldRequired,
                  minLengthMessage: authLocalization.auth.tooShort.replace("{{min}}", "2"),
                  trim: true,
                }),
            }}
          >
            {(field) => {
              const isInvalid = isAuthFormFieldInvalid(field.state.meta);
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="admin-org-name">{orgLocalization.name}</FieldLabel>
                  <Input
                    id="admin-org-name"
                    value={field.state.value}
                    placeholder={orgLocalization.namePlaceholder}
                    disabled={isPending}
                    onBlur={field.handleBlur}
                    onChange={(event) => {
                      const nextName = event.target.value;
                      field.handleChange(nextName);
                      if (!isEditing && !slugTouched) {
                        form.setFieldValue("slug", generateOrganizationSlug(nextName));
                      }
                    }}
                    aria-invalid={isInvalid}
                  />
                  <field.AuthFormFieldError />
                </Field>
              );
            }}
          </form.AppField>

          <form.AppField
            name="slug"
            validators={{
              onChange: ({ value }) => {
                const lengthError = validateStringLength(value, {
                  minLength: 2,
                  maxLength: 80,
                  requiredMessage: authLocalization.auth.fieldRequired,
                  minLengthMessage: authLocalization.auth.tooShort.replace("{{min}}", "2"),
                  trim: true,
                });
                if (lengthError) return lengthError;
                if (!ORGANIZATION_SLUG_PATTERN.test(value.trim().toLowerCase())) {
                  return "Slug must use lowercase letters, numbers, and hyphens only";
                }
                return undefined;
              },
            }}
          >
            {(field) => {
              const isInvalid = isAuthFormFieldInvalid(field.state.meta);
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="admin-org-slug">{orgLocalization.slug}</FieldLabel>
                  <Input
                    id="admin-org-slug"
                    value={field.state.value}
                    placeholder={orgLocalization.slugPlaceholder}
                    disabled={isPending}
                    className="font-mono text-sm"
                    onBlur={field.handleBlur}
                    onChange={(event) => {
                      setSlugTouched(true);
                      field.handleChange(event.target.value.toLowerCase());
                    }}
                    aria-invalid={isInvalid}
                  />
                  <field.AuthFormFieldError />
                </Field>
              );
            }}
          </form.AppField>

          {!isEditing && (
            <form.AppField
              name="ownerEmail"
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
                    <FieldLabel htmlFor="admin-org-owner-email">
                      {orgLocalization.owner} ({adminLocalization.email})
                    </FieldLabel>
                    <Input
                      id="admin-org-owner-email"
                      type="email"
                      value={field.state.value}
                      disabled={isPending}
                      onBlur={field.handleBlur}
                      onChange={(event) => field.handleChange(event.target.value)}
                      aria-invalid={isInvalid}
                    />
                    <FieldDescription>
                      Existing user who will receive initial {orgLocalization.owner.toLowerCase()}{" "}
                      ownership.
                    </FieldDescription>
                    <field.AuthFormFieldError />
                  </Field>
                );
              }}
            </form.AppField>
          )}

          <form.AppField
            name="logo"
            validators={{
              onChange: ({ value }) => {
                if (!value.trim()) return undefined;
                return validateAbsoluteUrl(value.trim(), {
                  allowedProtocols: ["http:", "https:"],
                  invalidMessage: "Logo URL must start with http:// or https://",
                });
              },
            }}
          >
            {(field) => {
              const isInvalid = isAuthFormFieldInvalid(field.state.meta);
              return (
                <Field data-invalid={isInvalid}>
                  <FieldLabel htmlFor="admin-org-logo">{orgLocalization.logo} URL</FieldLabel>
                  <Input
                    id="admin-org-logo"
                    type="url"
                    value={field.state.value}
                    placeholder="https://example.com/logo.png"
                    disabled={isPending}
                    onBlur={field.handleBlur}
                    onChange={(event) => field.handleChange(event.target.value)}
                    aria-invalid={isInvalid}
                  />
                  <field.AuthFormFieldError />
                </Field>
              );
            }}
          </form.AppField>
        </div>

        <DialogFooter>
          <DialogClose
            type="button"
            disabled={isPending}
            className={buttonVariants({ variant: "outline" })}
          >
            {adminLocalization.cancel}
          </DialogClose>
          <form.AuthFormSubmitButton disabled={isPending}>
            {organization ? adminLocalization.saveChanges : orgLocalization.createOrganization}
          </form.AuthFormSubmitButton>
        </DialogFooter>
      </form.AuthFormRoot>
    </form.AppForm>
  );
}
