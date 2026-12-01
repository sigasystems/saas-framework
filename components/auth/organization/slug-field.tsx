"use client";

import { useEffect, useState } from "react";

import type { OrganizationAuthClient } from "@better-auth-ui/core/plugins/organization";
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import { useCheckSlug } from "@better-auth-ui/react/plugins/organization";
import { useDebouncer } from "@tanstack/react-pacer";
import { Check, X } from "lucide-react";

import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { InputGroup, InputGroupAddon, InputGroupInput } from "@/components/ui/input-group";
import { Spinner } from "@/components/ui/spinner";

import { sanitizeSlug } from "./sanitize-slug";

/** Props for the `SlugField` component. */
export type SlugFieldProps = {
  value: string;
  onChange: (value: string) => void;
  currentSlug?: string;
  disabled?: boolean;
  id?: string;
};

/**
 * Organization slug field with debounced availability checking.
 */
export function SlugField({ value, onChange, currentSlug, disabled, id = "slug" }: SlugFieldProps) {
  const { authClient, localization: authLocalization } = useAuth<OrganizationAuthClient>();
  const {
    localization,
    checkSlug: checkSlugEnabled,
    slugPrefix,
  } = useAuthPlugin(organizationPlugin);

  const [errorState, setErrorState] = useState<{
    value: string;
    message: string;
  }>();
  const slugError = errorState?.value === value ? errorState.message : undefined;

  const {
    mutate: checkSlug,
    data: checkSlugData,
    error: checkSlugError,
    reset: resetCheckSlug,
  } = useCheckSlug(authClient);

  const debouncer = useDebouncer(
    (next: string) => {
      if (!checkSlugEnabled || !next.trim() || next.trim() === currentSlug) return;

      checkSlug({ slug: next.trim() });
    },
    { wait: 500 }
  );

  useEffect(() => {
    if (!checkSlugEnabled) return;

    resetCheckSlug();
    debouncer.maybeExecute(value);
  }, [checkSlugEnabled, value, debouncer, resetCheckSlug]);

  return (
    <Field data-invalid={!!slugError}>
      <FieldLabel htmlFor={id}>{localization.slug}</FieldLabel>

      <InputGroup>
        {slugPrefix && <InputGroupAddon align="inline-start">{slugPrefix}</InputGroupAddon>}

        <InputGroupInput
          id={id}
          name="slug"
          value={value}
          onChange={(e) => {
            onChange(sanitizeSlug(e.target.value));
            setErrorState(undefined);
          }}
          onInvalid={(e) => {
            e.preventDefault();
            setErrorState({
              value,
              message: authLocalization.auth.fieldRequired,
            });
          }}
          aria-invalid={!!slugError}
          placeholder={localization.slugPlaceholder}
          required
          disabled={disabled}
        />

        {checkSlugEnabled && !!value.trim() && value.trim() !== currentSlug && (
          <InputGroupAddon align="inline-end">
            {checkSlugData?.status ? (
              <Check className="text-foreground size-4" />
            ) : checkSlugError ? (
              <X className="text-destructive size-4" />
            ) : (
              <Spinner />
            )}
          </InputGroupAddon>
        )}
      </InputGroup>

      <FieldError>{slugError}</FieldError>
    </Field>
  );
}
