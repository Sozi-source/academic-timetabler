'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Check, Eye, EyeOff, KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react';

export function ExternalTrainerForceCodeChange({
  trainerName,
}: {
  trainerName: string;
}) {
  const router = useRouter();
  const [newCode, setNewCode] = useState('');
  const [confirmCode, setConfirmCode] = useState('');
  const [showCodes, setShowCodes] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const isValidLength = newCode.length >= 6 && newCode.length <= 32;
  const matchesConfirm = newCode.length > 0 && newCode === confirmCode;
  const canSubmit = isValidLength && matchesConfirm && !pending;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSubmit) return;

    setPending(true);
    setError(null);

    try {
      const response = await fetch('/api/external-trainer/change-code', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ newCode, confirmCode }),
      });
      const result = (await response.json()) as { success?: boolean; message?: string };

      if (!response.ok || !result.success) {
        setError(result.message ?? 'Could not save code. Try again.');
        return;
      }

      router.refresh();
    } catch {
      setError('Could not save code. Try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className="relative mx-auto mt-4 w-full max-w-[24.5rem] overflow-hidden rounded-3xl border border-[#d7e5e1] bg-white px-6 pb-6 pt-7 shadow-[0_24px_60px_-16px_rgba(11,79,74,0.16)] sm:mt-8 sm:px-7 sm:pb-7 sm:pt-8"
      aria-labelledby="change-code-title"
    >
      <span
        className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0b4f4a] via-[#e5bd32] to-[#0b4f4a]"
        aria-hidden="true"
      />

      <header className="mb-6 flex flex-col items-center text-center">
        <span className="flex size-12 items-center justify-center rounded-2xl bg-[#0b4f4a] text-[#ffd400] shadow-md shadow-[#0b4f4a]/20">
          <ShieldCheck className="size-5.5" aria-hidden="true" />
        </span>
        <h1
          id="change-code-title"
          className="mt-4 text-xl font-bold tracking-tight text-[#143731]"
        >
          Set New Code
        </h1>
        <p className="mt-1 text-xs font-medium text-[#607670]">
          {trainerName}
        </p>
      </header>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-danger-border bg-danger-surface px-3 py-2.5 text-xs font-medium leading-relaxed text-danger"
          >
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="new-access-code" className="text-[11px] font-semibold uppercase tracking-wider text-[#4d645e]">
            New code
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#768c86]" aria-hidden="true" />
            <input
              id="new-access-code"
              type={showCodes ? 'text' : 'password'}
              autoComplete="new-password"
              autoCorrect="off"
              spellCheck={false}
              minLength={6}
              maxLength={32}
              required
              disabled={pending}
              value={newCode}
              onChange={(event) => setNewCode(event.target.value)}
              placeholder="6+ characters"
              className="h-11.5 w-full rounded-xl border border-[#cddcd8] bg-[#f9fbfa] pl-10 pr-11 text-sm text-[#143731] outline-none transition placeholder:text-[#93a49f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:opacity-70"
            />
            <button
              type="button"
              onClick={() => setShowCodes((prev) => !prev)}
              aria-label={showCodes ? 'Hide codes' : 'Show codes'}
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#768c86] transition hover:bg-[#eaf2f0] hover:text-[#143731]"
            >
              {showCodes ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirm-access-code" className="text-[11px] font-semibold uppercase tracking-wider text-[#4d645e]">
            Confirm code
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#768c86]" aria-hidden="true" />
            <input
              id="confirm-access-code"
              type={showCodes ? 'text' : 'password'}
              autoComplete="new-password"
              autoCorrect="off"
              spellCheck={false}
              minLength={6}
              maxLength={32}
              required
              disabled={pending}
              value={confirmCode}
              onChange={(event) => setConfirmCode(event.target.value)}
              placeholder="Re-enter code"
              className="h-11.5 w-full rounded-xl border border-[#cddcd8] bg-[#f9fbfa] pl-10 pr-3.5 text-sm text-[#143731] outline-none transition placeholder:text-[#93a49f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:opacity-70"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5">
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
              isValidLength
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-[#f4f7f6] text-[#7a8f89] ring-1 ring-[#e2eae7]'
            }`}
          >
            <Check className="size-3" aria-hidden="true" />
            6+ chars
          </span>
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold transition ${
              matchesConfirm
                ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                : 'bg-[#f4f7f6] text-[#7a8f89] ring-1 ring-[#e2eae7]'
            }`}
          >
            <Check className="size-3" aria-hidden="true" />
            Codes match
          </span>
        </div>

        <button
          type="submit"
          disabled={!canSubmit}
          className="mt-1 flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4f4a] px-4 text-sm font-semibold text-white shadow-md shadow-[#0b4f4a]/15 transition hover:bg-[#0f645d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#8fbab4] disabled:shadow-none"
        >
          {pending ? (
            <LoaderCircle className="size-4 animate-spin text-[#ffd400]" aria-hidden="true" />
          ) : (
            <ShieldCheck className="size-4 text-[#ffd400]" aria-hidden="true" />
          )}
          {pending ? 'Saving…' : 'Save & continue'}
        </button>
      </form>
    </section>
  );
}
