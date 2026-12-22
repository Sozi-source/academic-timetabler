'use client';

import { AlertCircle, CheckCircle2, LoaderCircle, LockOpen, RotateCcw } from 'lucide-react';
import { useActionState, useState } from 'react';

import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

import { unlockExternalTrainerAction } from './actions';
import {
  initialTrainerAccessActionState,
  type TrainerAccessActionState,
} from './types';

interface TrainerAccessUnlockActionProps {
  trainerId: string;
  trainerName: string;
  isLocked: boolean;
}

export function TrainerAccessUnlockAction({
  trainerId,
  trainerName,
  isLocked,
}: TrainerAccessUnlockActionProps) {
  const [confirmStateRef, setConfirmStateRef] = useState<TrainerAccessActionState | null>(null);
  const [state, formAction, pending] = useActionState(
    unlockExternalTrainerAction,
    initialTrainerAccessActionState,
  );
  const [dismissedState, setDismissedState] =
    useState<TrainerAccessActionState | null>(null);

  const confirmOpen = confirmStateRef === state;
  const hasResult = state.status !== 'idle' && Boolean(state.message);
  const resultOpen = hasResult && dismissedState !== state;

  return (
    <>
      <button
        type="button"
        onClick={() => setConfirmStateRef(state)}
        className={`inline-flex min-h-11 sm:min-h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-semibold shadow-2xs transition ${
          isLocked
            ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
            : 'border-border-strong bg-white text-text-secondary hover:bg-surface-subtle hover:text-text-primary'
        }`}
      >
        {isLocked ? (
          <LockOpen className="size-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <RotateCcw className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
        )}
        <span>{isLocked ? 'Unlock' : 'Reset PN'}</span>
      </button>

      <Dialog open={confirmOpen} onOpenChange={(open) => setConfirmStateRef(open ? state : null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base">
              {isLocked ? 'Unlock Trainer Account' : 'Reset External Access'}
            </DialogTitle>
            <DialogDescription>{trainerName}</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-3 text-xs leading-5 text-text-secondary">
            {isLocked ? (
              <p>
                This account is locked after 3 failed attempts. Choose whether to simply unlock it (keeping their current code) or reset it back to their default uppercase staff number.
              </p>
            ) : (
              <p>
                Resetting to the default uppercase staff number requires {trainerName} to choose a new 6+ digit code on their next sign-in.
              </p>
            )}
          </DialogBody>
          <DialogFooter className="flex flex-wrap gap-2">
            {isLocked ? (
              <form action={formAction}>
                <input type="hidden" name="trainerId" value={trainerId} />
                <input type="hidden" name="mode" value="unlock" />
                <button
                  type="submit"
                  disabled={pending}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover disabled:opacity-60"
                >
                  {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <LockOpen className="size-3.5" />}
                  Unlock only
                </button>
              </form>
            ) : null}

            <form action={formAction}>
              <input type="hidden" name="trainerId" value={trainerId} />
              <input type="hidden" name="mode" value="reset_pn" />
              <button
                type="submit"
                disabled={pending}
                className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-border-strong bg-white px-3.5 py-2 text-xs font-semibold text-text-primary transition hover:bg-surface-subtle disabled:opacity-60"
              >
                {pending ? <LoaderCircle className="size-3.5 animate-spin" /> : <RotateCcw className="size-3.5" />}
                Reset to PN
              </button>
            </form>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={resultOpen}
        onOpenChange={(open) => {
          if (!open) setDismissedState(state);
        }}
      >
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-base">
              {state.status === 'success' ? (
                <CheckCircle2 className="size-4 text-emerald-600" aria-hidden="true" />
              ) : (
                <AlertCircle className="size-4 text-danger" aria-hidden="true" />
              )}
              {state.status === 'success' ? 'Access Updated' : 'Action Failed'}
            </DialogTitle>
          </DialogHeader>
          <DialogBody className="text-xs leading-5 text-text-secondary">
            {state.message}
          </DialogBody>
          <DialogFooter>
            <button
              type="button"
              onClick={() => setDismissedState(state)}
              className="inline-flex min-h-9 items-center justify-center rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-white transition hover:bg-primary-hover"
            >
              Done
            </button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
