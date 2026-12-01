"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
} from "react";

import { ConfirmDialog, type ConfirmDialogProps } from "@/components/ui/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export type ConfirmDialogOptions = Omit<
  ConfirmDialogProps,
  "open" | "onOpenChange" | "processing" | "onConfirm"
> & {
  onConfirm?: () => void | Promise<void>;
};

export type DialogRenderProps = {
  id: string;
  close: () => void;
};

export type OpenDialogOptions = {
  id?: string;
  title?: ReactNode;
  description?: ReactNode;
  content: ReactNode | ((props: DialogRenderProps) => ReactNode);
  footer?: ReactNode | ((props: DialogRenderProps) => ReactNode);
  showCloseButton?: boolean;
  className?: string;
  onClose?: () => void;
};

export type DialogContextValue = {
  confirm: (options: ConfirmDialogOptions) => Promise<boolean>;
  openDialog: (options: OpenDialogOptions) => string;
  closeDialog: (id?: string) => void;
  closeAll: () => void;
};

type ActiveConfirmState = {
  open: boolean;
  processing: boolean;
  options: ConfirmDialogOptions;
  resolve: (confirmed: boolean) => void;
};

type ActiveDialogEntry = OpenDialogOptions & {
  id: string;
  open: boolean;
};

const DialogContext = createContext<DialogContextValue | null>(null);

/**
 * Provides imperative `confirm` and custom `openDialog` helpers across the app.
 */
export function DialogProvider({ children }: { children: ReactNode }) {
  const [confirmState, setConfirmState] = useState<ActiveConfirmState | null>(null);
  const [dialogs, setDialogs] = useState<ActiveDialogEntry[]>([]);
  const nextIdRef = useRef(0);
  const confirmRef = useRef<ActiveConfirmState | null>(null);

  const updateConfirmState = useCallback(
    (updater: (prev: ActiveConfirmState | null) => ActiveConfirmState | null) => {
      setConfirmState((prev) => {
        const next = updater(prev);
        confirmRef.current = next;
        return next;
      });
    },
    []
  );

  const confirm = useCallback(
    (options: ConfirmDialogOptions) => {
      // Cancel any superseded pending confirmation before opening a new one.
      if (confirmRef.current?.open) {
        confirmRef.current.resolve(false);
      }

      return new Promise<boolean>((resolve) => {
        updateConfirmState(() => ({
          open: true,
          processing: false,
          options,
          resolve,
        }));
      });
    },
    [updateConfirmState]
  );

  const handleConfirmOpenChange = useCallback(
    (open: boolean) => {
      if (open) return;

      const current = confirmRef.current;
      if (!current || current.processing) return;

      current.resolve(false);
      updateConfirmState(() => null);
    },
    [updateConfirmState]
  );

  const handleConfirmAction = useCallback(async () => {
    const current = confirmRef.current;
    if (!current || current.processing) return;

    const { onConfirm } = current.options;
    if (!onConfirm) {
      current.resolve(true);
      updateConfirmState(() => null);
      return;
    }

    updateConfirmState((prev) => (prev ? { ...prev, processing: true } : null));

    try {
      await onConfirm();
      current.resolve(true);
      updateConfirmState(() => null);
    } catch {
      updateConfirmState((prev) => (prev ? { ...prev, processing: false } : null));
    }
  }, [updateConfirmState]);

  const closeDialog = useCallback((id?: string) => {
    setDialogs((prev) => {
      if (prev.length === 0) return prev;
      const targetId = id ?? prev[prev.length - 1]?.id;
      const target = prev.find((item) => item.id === targetId);
      target?.onClose?.();
      return prev.filter((item) => item.id !== targetId);
    });
  }, []);

  const closeAll = useCallback(() => {
    setDialogs((prev) => {
      prev.forEach((item) => item.onClose?.());
      return [];
    });
  }, []);

  const openDialog = useCallback((options: OpenDialogOptions) => {
    nextIdRef.current += 1;
    const id = options.id ?? `dialog-${nextIdRef.current}`;

    setDialogs((prev) => {
      const filtered = prev.filter((item) => item.id !== id);
      return [...filtered, { ...options, id, open: true }];
    });

    return id;
  }, []);

  const value = useMemo<DialogContextValue>(
    () => ({
      confirm,
      openDialog,
      closeDialog,
      closeAll,
    }),
    [confirm, openDialog, closeDialog, closeAll]
  );

  return (
    <DialogContext.Provider value={value}>
      {children}

      {confirmState ? (
        <ConfirmDialog
          open={confirmState.open}
          onOpenChange={handleConfirmOpenChange}
          title={confirmState.options.title}
          description={confirmState.options.description}
          confirmLabel={confirmState.options.confirmLabel}
          cancelLabel={confirmState.options.cancelLabel}
          variant={confirmState.options.variant}
          processing={confirmState.processing}
          onConfirm={handleConfirmAction}
        />
      ) : null}

      {dialogs.map((entry) => {
        const renderProps: DialogRenderProps = {
          id: entry.id,
          close: () => closeDialog(entry.id),
        };

        return (
          <Dialog
            key={entry.id}
            open={entry.open}
            onOpenChange={(open) => {
              if (!open) {
                closeDialog(entry.id);
              }
            }}
          >
            <DialogContent
              className={entry.className}
              showCloseButton={entry.showCloseButton ?? true}
            >
              {entry.title || entry.description ? (
                <DialogHeader>
                  {entry.title ? <DialogTitle>{entry.title}</DialogTitle> : null}
                  {entry.description ? (
                    <DialogDescription>{entry.description}</DialogDescription>
                  ) : null}
                </DialogHeader>
              ) : null}

              {typeof entry.content === "function" ? entry.content(renderProps) : entry.content}

              {entry.footer ? (
                <DialogFooter>
                  {typeof entry.footer === "function" ? entry.footer(renderProps) : entry.footer}
                </DialogFooter>
              ) : null}
            </DialogContent>
          </Dialog>
        );
      })}
    </DialogContext.Provider>
  );
}

/**
 * Accesses imperative dialog and confirmation modal helpers from `DialogProvider`.
 */
export function useDialog(): DialogContextValue {
  const context = useContext(DialogContext);
  if (!context) {
    throw new Error("useDialog must be used within a DialogProvider");
  }
  return context;
}
