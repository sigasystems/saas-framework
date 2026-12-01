"use client";

import { useState } from "react";

import type { OrganizationAuthClient } from "@better-auth-ui/core/plugins/organization";
import { organizationPlugin } from "@better-auth-ui/core/plugins/organization";
import { useAuth, useAuthPlugin } from "@better-auth-ui/react";
import {
  useAcceptInvitation,
  useRejectInvitation,
} from "@better-auth-ui/react/plugins/organization";
import type { Invitation } from "better-auth/client";
import { Check, Clock, X } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Spinner } from "@/components/ui/spinner";

export type UserInvitationRowProps = {
  invitation: Invitation & { organizationName?: string };
};

/**
 * Single invitation row with accept/reject actions for the current user.
 */
export function UserInvitationRow({ invitation }: UserInvitationRowProps) {
  const { authClient, localization } = useAuth<OrganizationAuthClient>();
  const [confirmRejectOpen, setConfirmRejectOpen] = useState(false);
  const { localization: organizationLocalization, roles } = useAuthPlugin(organizationPlugin);

  const { mutate: acceptInvitation, isPending: isAccepting } = useAcceptInvitation(authClient);

  const { mutate: rejectInvitation, isPending: isRejecting } = useRejectInvitation(authClient, {
    onSuccess: () => {
      setConfirmRejectOpen(false);
    },
  });

  return (
    <Item>
      <ItemMedia variant="icon">
        <Clock />
      </ItemMedia>
      <ItemContent>
        <ItemTitle>
          {invitation.organizationName}
          <Badge variant="secondary">{roles[invitation.role] ?? invitation.role}</Badge>
        </ItemTitle>
        <ItemDescription>
          {new Date(invitation.createdAt).toLocaleString(undefined, {
            dateStyle: "medium",
            timeStyle: "short",
          })}
        </ItemDescription>
      </ItemContent>
      <ItemActions>
        <Button
          variant="outline"
          size="sm"
          disabled={isAccepting || isRejecting}
          onClick={() => {
            acceptInvitation({ invitationId: invitation.id });
          }}
        >
          {isAccepting ? <Spinner /> : <Check />}

          {organizationLocalization.accept}
        </Button>

        <Button
          variant="outline"
          size="icon"
          className="text-destructive size-8"
          disabled={isAccepting || isRejecting}
          onClick={() => {
            setConfirmRejectOpen(true);
          }}
          aria-label={organizationLocalization.rejectInvitation}
        >
          {isRejecting ? <Spinner /> : <X />}
        </Button>
      </ItemActions>

      <ConfirmDialog
        open={confirmRejectOpen}
        onOpenChange={setConfirmRejectOpen}
        title={organizationLocalization.rejectInvitation}
        description={`Decline the invitation to join ${invitation.organizationName || organizationLocalization.organization}?`}
        confirmLabel={organizationLocalization.rejectInvitation}
        cancelLabel={localization.settings.cancel}
        processing={isRejecting}
        onConfirm={() => {
          rejectInvitation({ invitationId: invitation.id });
        }}
      />
    </Item>
  );
}
