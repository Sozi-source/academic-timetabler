'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, CheckCircle2, Eye, EyeOff, KeyRound, LoaderCircle, ShieldCheck } from 'lucide-react';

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

  const isDigitsAndLength = /^\d{6,16}$/.test(newCode);
  const matchesConfirm = newCode.length > 0 && newCode === confirmCode;
  const canSubmit = isDigitsAndLength && matchesConfirm && !pending;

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
        setError(result.message ?? 'Unable to update your access code. Please try again.');
        return;
      }

      router.refresh();
    } catch {
      setError('Unable to update your access code right now. Please try again.');
    } finally {
      setPending(false);
    }
  }

  return (
    <section
      className="mx-auto max-w-md rounded-2xl border border-[#dce7e4] bg-white p-5 shadow-sm sm:p-6"
      aria-labelledby="change-code-title"
    >
      <div className="mb-4 flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#e8f4f2] text-[#0f766e]">
          <ShieldCheck className="size-5" aria-hidden="true" />
        </span>
        <div>
          <h1 id="change-code-title" className="text-lg font-bold tracking-tight text-[#173b35]">
            Set your personal access code
          </h1>
          <p className="mt-1 text-xs leading-5 text-[#5c726c]">
            Welcome, {trainerName}. Before accessing marks or signing sheets, replace your default staff number with a private code of at least 6 digits.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        {error ? (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-danger-border bg-danger-surface px-3.5 py-3 text-xs text-danger">
            <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <p>{error}</p>
          </div>
        ) : null}

        <div className="space-y-1.5">
          <label htmlFor="new-access-code" className="text-xs font-semibold text-[#183b35]">
            New access code (6–16 digits)
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#71837e]" aria-hidden="true" />
            <input
              id="new-access-code"
              type={showCodes ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              pattern="[0-9]{6,16}"
              minLength={6}
              maxLength={16}
              required
              disabled={pending}
              value={newCode}
              onChange={(event) => setNewCode(event.target.value.replace(/\D/g, '').slice(0, 16))}
              placeholder="Enter at least 6 digits"
              className="h-11 w-full rounded-xl border border-[#cbd9d5] bg-[#fbfdfc] pl-10 pr-11 font-mono text-sm tracking-[0.2em] text-[#183b35] outline-none transition placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-[#87958f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10"
            />
            <button
              type="button"
              onClick={() => setShowCodes((prev) => !prev)}
              aria-label={showCodes ? 'Hide codes' : 'Show codes'}
              className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#71837e] transition hover:bg-[#edf3f1] hover:text-[#183b35]"
            >
              {showCodes ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="confirm-access-code" className="text-xs font-semibold text-[#183b35]">
            Confirm new access code
          </label>
          <div className="relative">
            <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#71837e]" aria-hidden="true" />
            <input
              id="confirm-access-code"
              type={showCodes ? 'text' : 'password'}
              inputMode="numeric"
              autoComplete="new-password"
              pattern="[0-9]{6,16}"
              minLength={6}
              maxLength={16}
              required
              disabled={pending}
              value={confirmCode}
              onChange={(event) => setConfirmCode(event.target.value.replace(/\D/g, '').slice(0, 16))}
              placeholder="Re-enter your new code"
              className="h-11 w-full rounded-xl border border-[#cbd9d5] bg-[#fbfdfc] pl-10 pr-3 font-mono text-sm tracking-[0.2em] text-[#183b35] outline-none transition placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-[#87958f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10"
            />
          </div>
        </div>

        <ul className="space-y-1 rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3.5 py-2.5 text-xs text-[#5c726c]">
          <li className={`flex items-center gap-2 ${isDigitsAndLength ? 'font-semibold text-emerald-700' : ''}`}>
            <CheckCircle2 className={`size-3.5 shrink-0 ${isDigitsAndLength ? 'text-emerald-600' : 'text-[#9bb0aa]'}`} aria-hidden="true" />
            At least 6 digits (numbers only)
          </li>
          <li className={`flex items-center gap-2 ${matchesConfirm ? 'font-semibold text-emerald-700' : ''}`}>
            <CheckCircle2 className={`size-3.5 shrink-0 ${matchesConfirm ? 'text-emerald-600' : 'text-[#9bb0aa]'}`} aria-hidden="true" />
            Confirmation matches
          </li>
        </ul>

        <button
          type="submit"
          disabled={!canSubmit}
          className="flex h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b625b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] disabled:cursor-not-allowed disabled:bg-[#83bdb3]"
        >
          {pending ? <LoaderCircle className="size-4 animate-spin text-[#fff2b2]" aria-hidden="true" /> : <ShieldCheck className="size-4 text-[#fff2b2]" aria-hidden="true" />}
          {pending ? 'Saving code…' : 'Save code & continue'}
        </button>
      </form>
    </section>
  );
}
