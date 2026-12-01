"use client";

import { useState } from "react";

import {
  type AuthSocialProvider,
  getAuthCallbackURL,
  getAuthErrorMessage,
  getProviderId,
  getProviderName,
  isReauthenticationRequiredError,
} from "@better-auth-ui/core";
import {
  renderProviderIcon,
  useAccountInfo,
  useAuth,
  useLinkSocial,
  useUnlinkAccount,
} from "@better-auth-ui/react";
import type { Account } from "better-auth";
import { cn } from "cn";
import { Link2, Link2Off, Plug } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemMedia,
  ItemTitle,
} from "@/components/ui/item";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";

import { ReauthenticationAction } from "../../reauthentication";

export type LinkedAccountProps = {
  account?: Account;
  canUnlink?: boolean;
  provider: AuthSocialProvider | (string & Record<never, never>);
};

/**
 * Render a single linked social account row with provider info and link/unlink control.
 *
 * Fetches additional account information from the provider using the accountInfo API
 * and displays the provider name, account details, and a link/unlink button.
 *
 * @param account - The account object containing id, accountId, and providerId
 * @param provider - The provider id
 * @returns A JSX element containing the linked account row
 */
function readAccountString(data: unknown, key: "login" | "username") {
  if (typeof data !== "object" || data === null || !(key in data)) return undefined;
  const value: unknown = Reflect.get(data, key);
  return typeof value === "string" ? value : undefined;
}

export function LinkedAccount({ account, canUnlink = true, provider }: LinkedAccountProps) {
  const { authClient, baseURL, localization } = useAuth();
  const [confirmUnlinkOpen, setConfirmUnlinkOpen] = useState(false);

  const { data: accountInfo, isPending: isLoadingInfo } = useAccountInfo(authClient, {
    query: { accountId: account?.id ?? "" },
  });

  const { mutate: linkSocial, isPending: isLinking } = useLinkSocial(authClient);

  const unlinkAccount = useUnlinkAccount(authClient, {
    meta: { errorPresentation: "inline" },
    onError: (error) => {
      setConfirmUnlinkOpen(false);
      if (!isReauthenticationRequiredError(error)) {
        const message = getAuthErrorMessage(error, localization);
        if (message) {
          console.error("[Better Auth UI]", error);
          toast.error(message);
        }
      }
    },
    onSuccess: () => {
      setConfirmUnlinkOpen(false);
      toast.success(localization.settings.accountUnlinked);
    },
  });

  const providerId = getProviderId(provider);
  const providerIcon = renderProviderIcon(provider);
  const providerName = getProviderName(provider);
  const accountData = accountInfo?.data;
  const accountLogin = readAccountString(accountData, "login");
  const accountUsername = readAccountString(accountData, "username");

  const displayName =
    accountLogin ||
    accountUsername ||
    accountInfo?.user.email ||
    accountInfo?.user.name ||
    account?.accountId;

  const needsReauthentication = isReauthenticationRequiredError(unlinkAccount.error);

  return (
    <>
      <Item>
        <ItemMedia variant="icon" className={cn(!account && "opacity-50")}>
          {providerIcon ? providerIcon : <Plug />}
        </ItemMedia>
        <ItemContent>
          <ItemTitle>{providerName}</ItemTitle>
          {account && isLoadingInfo ? (
            <Skeleton className="my-0.5 h-3 w-24" />
          ) : (
            <ItemDescription>
              {account
                ? displayName
                : localization.settings.linkProvider.replace("{{provider}}", providerName)}
            </ItemDescription>
          )}
        </ItemContent>
        <ItemActions>
          {account ? (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setConfirmUnlinkOpen(true);
              }}
              disabled={unlinkAccount.isPending || !canUnlink}
              title={canUnlink ? undefined : localization.settings.lastAccountUnlinkingDisabled}
              aria-label={localization.settings.unlinkProvider.replace(
                "{{provider}}",
                providerName
              )}
            >
              {unlinkAccount.isPending ? <Spinner /> : <Link2Off />}
              {localization.settings.unlinkProvider.replace("{{provider}}", "").trim()}
            </Button>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                linkSocial({
                  provider: providerId,
                  callbackURL: getAuthCallbackURL(baseURL, window.location.pathname),
                });
              }}
              disabled={isLinking}
              aria-label={localization.settings.linkProvider.replace("{{provider}}", providerName)}
            >
              {isLinking ? <Spinner /> : <Link2 />}
              {localization.settings.link}
            </Button>
          )}
        </ItemActions>
      </Item>
      {account && (
        <>
          <ConfirmDialog
            open={confirmUnlinkOpen && !needsReauthentication}
            onOpenChange={setConfirmUnlinkOpen}
            title={localization.settings.unlinkProvider.replace("{{provider}}", providerName)}
            description={`You will no longer be able to sign in with this ${providerName} account.`}
            confirmLabel={localization.settings.unlinkProvider.replace("{{provider}}", "").trim()}
            cancelLabel={localization.settings.cancel}
            processing={unlinkAccount.isPending}
            onConfirm={() => {
              unlinkAccount.mutate({ accountId: account.id });
            }}
          />

          <Dialog
            open={needsReauthentication}
            onOpenChange={(nextOpen) => {
              if (!nextOpen) unlinkAccount.reset();
            }}
          >
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="sr-only">
                  {localization.settings.reauthenticationTitle}
                </DialogTitle>
              </DialogHeader>
              <ReauthenticationAction showTitle={false} />
            </DialogContent>
          </Dialog>
        </>
      )}
    </>
  );
}
