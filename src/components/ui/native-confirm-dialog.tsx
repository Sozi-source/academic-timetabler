'use client';

import {
  AlertTriangle,
  CheckCircle2,
  Loader2,
  Trash2,
  X,
} from 'lucide-react';
import {
  useEffect,
  useId,
  useRef,
  type ReactNode,
} from 'react';

interface NativeConfirmDialogProps {
  open: boolean;
  title: string;
  description: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'default' | 'warning' | 'danger';
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function NativeConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'default',
  pending = false,
  onConfirm,
  onCancel,
}: NativeConfirmDialogProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
      cancelRef.current?.focus();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const iconTone =
    variant === 'danger'
      ? 'bg-rose-50 text-rose-600 ring-1 ring-rose-200/80'
      : variant === 'warning'
        ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200/80'
        : 'bg-primary-soft text-primary-deep ring-1 ring-primary/20';

  const confirmTone =
    variant === 'danger'
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : variant === 'warning'
        ? 'bg-amber-600 hover:bg-amber-700 text-white'
        : 'bg-primary hover:bg-primary-hover text-primary-foreground';

  const bottomAccent =
    variant === 'danger'
      ? 'from-rose-500/80 via-rose-600 to-rose-500/80'
      : variant === 'warning'
        ? 'from-amber-400/80 via-amber-500 to-amber-400/80'
        : 'from-emerald-400/70 via-primary to-teal-400/70';

  const Icon =
    variant === 'danger'
      ? Trash2
      : variant === 'warning'
        ? AlertTriangle
        : CheckCircle2;

  function isPointerOutsideDialog(
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement,
  ) {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) {
          onCancel();
        }
      }}
      onPointerDown={(event) => {
        const dialog = dialogRef.current;
        pressedOutsideRef.current =
          Boolean(dialog) && isPointerOutsideDialog(event, dialog!);
      }}
      onPointerUp={(event) => {
        const dialog = dialogRef.current;
        if (
          !pending &&
          dialog &&
          pressedOutsideRef.current &&
          isPointerOutsideDialog(event, dialog)
        ) {
          onCancel();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-surface p-0 text-left shadow-2xl"
    >
      <div className="relative overflow-hidden">
        <button
          type="button"
          disabled={pending}
          onClick={onCancel}
          aria-label="Close confirmation"
          className="absolute right-3 top-3 rounded-lg p-1.5 text-text-subtle transition hover:bg-surface-subtle hover:text-text-primary disabled:opacity-50 cursor-pointer"
        >
          <X className="size-4" aria-hidden="true" />
        </button>

        <div className="px-5 pt-6 pb-5 text-center sm:px-6">
          <div className="mx-auto flex justify-center">
            <span
              className={`flex size-12 items-center justify-center rounded-full ${iconTone}`}
            >
              <Icon className="size-6" aria-hidden="true" />
            </span>
          </div>

          <h1
            id={titleId}
            className="mt-3 text-base font-extrabold tracking-tight text-text-primary"
          >
            {title}
          </h1>

          <div className="mt-2.5 text-xs leading-5 text-text-secondary">
            {description}
          </div>

          <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-center sm:gap-2.5">
            <button
              ref={cancelRef}
              type="button"
              disabled={pending}
              onClick={onCancel}
              className="inline-flex min-h-9 w-full items-center justify-center rounded-lg border border-border-strong bg-surface px-4 py-1.5 text-xs font-bold text-text-primary transition hover:bg-surface-subtle disabled:opacity-50 cursor-pointer sm:w-auto sm:min-w-[6.5rem]"
            >
              {cancelLabel}
            </button>

            <button
              type="button"
              disabled={pending}
              onClick={onConfirm}
              className={`inline-flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-bold shadow-xs transition disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer sm:w-auto sm:min-w-[8rem] ${confirmTone}`}
            >
              {pending ? (
                <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              <span>{pending ? 'Working…' : confirmLabel}</span>
            </button>
          </div>
        </div>

        <div
          className={`h-1 w-full bg-gradient-to-r ${bottomAccent}`}
          aria-hidden="true"
        />
      </div>
    </dialog>
  );
}
