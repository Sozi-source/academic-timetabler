'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Eye, EyeOff, LoaderCircle, LockKeyhole, LogIn, Mail } from 'lucide-react';

export function ExternalTrainerPinForm() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [credential, setCredential] = useState('');
  const [showValue, setShowValue] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [isLocked, setIsLocked] = useState(false);
  const [pending, setPending] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage(null);
    setIsLocked(false);

    try {
      const response = await fetch('/api/external-trainer/pin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          pin: credential,
        }),
      });
      const result = (await response.json()) as {
        message?: string;
        success?: boolean;
        locked?: boolean;
        mustChangeCode?: boolean;
      };

      if (!response.ok || !result.success) {
        setIsLocked(Boolean(result.locked) || response.status === 423);
        setMessage(result.message ?? 'Unable to sign in. Check your details and try again.');
        return;
      }

      router.replace('/external-trainer/units');
      router.refresh();
    } catch {
      setMessage('Unable to sign in right now. Please try again.');
    } finally {
      setPending(false);
    }
  }

  const canSubmit = email.trim().includes('@') && credential.length >= 4 && !pending;

  return (
    <form onSubmit={submit} className="space-y-3.5">
      {message ? (
        <div
          role="alert"
          className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-3 text-sm ${
            isLocked
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-danger-border bg-danger-surface text-danger'
          }`}
        >
          <AlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p>{message}</p>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="external-trainer-email" className="text-xs font-semibold text-[#183b35]">
          Registered email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#71837e]" aria-hidden="true" />
          <input
            id="external-trainer-email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            disabled={pending}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="name@icmhs.co.ke"
            className="h-11 w-full rounded-xl border border-[#cbd9d5] bg-[#fbfdfc] pl-10 pr-3 text-sm text-[#183b35] outline-none transition placeholder:text-[#87958f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:bg-[#f1f5f4]"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="external-trainer-pin" className="text-xs font-semibold text-[#183b35]">
            Staff number / Access code
          </label>
          <span className="rounded-full border border-[#f0dfa0] bg-[#fff9df] px-2 py-0.5 text-[10px] font-semibold text-[#77621a]">
            First login: exact PN
          </span>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#71837e]" aria-hidden="true" />
          <input
            id="external-trainer-pin"
            type={showValue ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="characters"
            autoCorrect="off"
            spellCheck={false}
            minLength={4}
            maxLength={32}
            required
            disabled={pending}
            value={credential}
            onChange={(event) => setCredential(event.target.value)}
            placeholder="e.g. ICM/PN194 or your 6+ digit code"
            className="h-11 w-full rounded-xl border border-[#cbd9d5] bg-[#fbfdfc] pl-10 pr-11 font-mono text-sm tracking-wide text-[#183b35] outline-none transition placeholder:font-sans placeholder:text-xs placeholder:tracking-normal placeholder:text-[#87958f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:bg-[#f1f5f4]"
          />
          <button
            type="button"
            onClick={() => setShowValue((prev) => !prev)}
            aria-label={showValue ? 'Hide access code' : 'Show access code'}
            className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#71837e] transition hover:bg-[#edf3f1] hover:text-[#183b35]"
          >
            {showValue ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="flex h-10.5 w-full items-center justify-center gap-2 rounded-xl bg-[#0f766e] px-4 text-sm font-semibold text-white shadow-sm transition hover:bg-[#0b625b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] disabled:cursor-not-allowed disabled:bg-[#83bdb3]"
      >
        {pending ? <LoaderCircle className="size-4 animate-spin text-[#fff2b2]" aria-hidden="true" /> : <LogIn className="size-4 text-[#fff2b2]" aria-hidden="true" />}
        {pending ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="text-center text-xs leading-5 text-[#71817c]">
        3 incorrect attempts lock your account and require department administrator intervention.
      </p>
    </form>
  );
}
