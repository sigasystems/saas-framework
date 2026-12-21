"use client";

import { useEffect } from "react";

import { validateEmailAddress, validateStringLength } from "@better-auth-ui/core";
import { type AdminAuthClient, adminPlugin } from "@better-auth-ui/core/plugins/admin";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import { useCreateAdminUser } from "@better-auth-ui/react/plugins/admin";
import { UserPlus } from "lucide-react";
import { toast } from "sonner";

import { isAuthFormFieldInvalid, useAuthForm } from "@/components/auth/auth-form";
import { buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Field, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { PLATFORM_ROLE_LABELS, type PlatformRole } from "@/lib/auth/admin-permissions";

type AdminCreateUserDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

/**
 * Dialog for platform administrators to create a user via Better Auth `admin.createUser`.
 */
export function AdminCreateUserDialog({ open, onOpenChange }: AdminCreateUserDialogProps) {
  const { authClient, localization: authLocalization } = useAuth<AdminAuthClient>();
  const { defaultRole, localization, roles } = useAuthPlugin(adminPlugin);

  const { mutateAsync: createUser, isPending } = useCreateAdminUser(authClient);

  const form = useAuthForm({
    defaultValues: {
      name: "",
      email: "",
      password: "",
      role: defaultRole,
    },
    onSubmit: async ({ value }) => {
      try {
        await createUser({
          name: value.name.trim(),
          email: value.email.trim().toLowerCase(),
          password: value.password,
          role: value.role as "user" | "admin",
        });
        toast.success("User created successfully");
        onOpenChange(false);
      } catch (error) {
        toast.error(
          error instanceof Error && error.message ? error.message : "Could not create user"
        );
      }
    },
  });

  const { reset } = form;

  useEffect(() => {
    if (open) {
      reset({
        name: "",
        email: "",
        password: "",
        role: defaultRole,
      });
    }
  }, [defaultRole, open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <form.AppForm>
          <form.AuthFormRoot className="flex flex-col gap-5">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <UserPlus className="size-4" />
                {localization.createUser}
              </DialogTitle>
              <DialogDescription>{localization.usersDescription}</DialogDescription>
            </DialogHeader>

            <div className="flex flex-col gap-4">
              <form.AppField
                name="name"
                validators={{
                  onChange: ({ value }) =>
                    validateStringLength(value, {
                      requiredMessage: authLocalization.auth.fieldRequired,
                      trim: true,
                    }),
                }}
              >
                {(field) => {
                  const isInvalid = isAuthFormFieldInvalid(field.state.meta);
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor="admin-create-name">{localization.name}</FieldLabel>
                      <Input
                        id="admin-create-name"
                        value={field.state.value}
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

              <form.AppField
                name="email"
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
                      <FieldLabel htmlFor="admin-create-email">{localization.email}</FieldLabel>
                      <Input
                        id="admin-create-email"
                        type="email"
                        value={field.state.value}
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

              <form.AppField
                name="password"
                validators={{
                  onChange: ({ value }) =>
                    validateStringLength(value, {
                      minLength: 8,
                      requiredMessage: authLocalization.auth.fieldRequired,
                      minLengthMessage: authLocalization.auth.tooShort.replace("{{min}}", "8"),
                    }),
                }}
              >
                {(field) => {
                  const isInvalid = isAuthFormFieldInvalid(field.state.meta);
                  return (
                    <Field data-invalid={isInvalid}>
                      <FieldLabel htmlFor="admin-create-password">
                        {localization.password}
                      </FieldLabel>
                      <Input
                        id="admin-create-password"
                        type="password"
                        autoComplete="new-password"
                        value={field.state.value}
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

              <form.AppField name="role">
                {(field) => (
                  <Field>
                    <FieldLabel htmlFor="admin-create-role">{localization.role}</FieldLabel>
                    <Select
                      value={field.state.value}
                      onValueChange={(value) => {
                        if (value) field.handleChange(value);
                      }}
                      disabled={isPending}
                    >
                      <SelectTrigger id="admin-create-role" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((roleKey) => (
                          <SelectItem key={roleKey} value={roleKey}>
                            {PLATFORM_ROLE_LABELS[roleKey as PlatformRole] ?? roleKey}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                )}
              </form.AppField>
            </div>

            <DialogFooter>
              <DialogClose
                type="button"
                disabled={isPending}
                className={buttonVariants({ variant: "outline" })}
              >
                {localization.cancel}
              </DialogClose>
              <form.AuthFormSubmitButton disabled={isPending}>
                {localization.createUser}
              </form.AuthFormSubmitButton>
            </DialogFooter>
          </form.AuthFormRoot>
        </form.AppForm>
      </DialogContent>
    </Dialog>
  );
}
