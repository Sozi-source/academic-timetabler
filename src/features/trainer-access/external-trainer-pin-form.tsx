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
        setMessage(result.message ?? 'Invalid email or access code.');
        return;
      }

      router.replace('/external-trainer/units');
      router.refresh();
    } catch {
      setMessage('Unable to sign in. Try again.');
    } finally {
      setPending(false);
    }
  }

  const canSubmit = email.trim().includes('@') && credential.length >= 4 && !pending;

  return (
    <form onSubmit={submit} className="space-y-4">
      {message ? (
        <div
          role="alert"
          className={`flex items-start gap-2 rounded-xl border px-3 py-2.5 text-xs font-medium leading-relaxed ${
            isLocked
              ? 'border-rose-300 bg-rose-50 text-rose-900'
              : 'border-danger-border bg-danger-surface text-danger'
          }`}
        >
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
          <p>{message}</p>
        </div>
      ) : null}

      <div className="space-y-1.5">
        <label htmlFor="external-trainer-email" className="text-[11px] font-semibold uppercase tracking-wider text-[#4d645e]">
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#768c86]" aria-hidden="true" />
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
            className="h-11.5 w-full rounded-xl border border-[#cddcd8] bg-[#f9fbfa] pl-10 pr-3.5 text-sm text-[#143731] outline-none transition placeholder:text-[#93a49f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:opacity-70"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="external-trainer-pin" className="text-[11px] font-semibold uppercase tracking-wider text-[#4d645e]">
            Staff No. / Code
          </label>
          <span className="rounded-full bg-[#fff8dc] px-2 py-0.5 text-[10px] font-semibold text-[#7b6519] ring-1 ring-[#f0dfa0]/80">
            PN uppercase
          </span>
        </div>
        <div className="relative">
          <LockKeyhole className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-[#768c86]" aria-hidden="true" />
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
            placeholder="ICM/PN194"
            className="h-11.5 w-full rounded-xl border border-[#cddcd8] bg-[#f9fbfa] pl-10 pr-11 font-mono text-sm tracking-wide text-[#143731] outline-none transition placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-[#93a49f] focus:border-[#0f766e] focus:bg-white focus:ring-4 focus:ring-[#0f766e]/10 disabled:cursor-wait disabled:opacity-70"
          />
          <button
            type="button"
            onClick={() => setShowValue((prev) => !prev)}
            aria-label={showValue ? 'Hide code' : 'Show code'}
            className="absolute right-2 top-1/2 flex size-8 -translate-y-1/2 items-center justify-center rounded-lg text-[#768c86] transition hover:bg-[#eaf2f0] hover:text-[#143731]"
          >
            {showValue ? <EyeOff className="size-4" aria-hidden="true" /> : <Eye className="size-4" aria-hidden="true" />}
          </button>
        </div>
      </div>

      <button
        type="submit"
        disabled={!canSubmit}
        className="mt-1 flex h-11.5 w-full items-center justify-center gap-2 rounded-xl bg-[#0b4f4a] px-4 text-sm font-semibold text-white shadow-md shadow-[#0b4f4a]/15 transition hover:bg-[#0f645d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] active:scale-[0.99] disabled:cursor-not-allowed disabled:bg-[#8fbab4] disabled:shadow-none"
      >
        {pending ? (
          <LoaderCircle className="size-4 animate-spin text-[#ffd400]" aria-hidden="true" />
        ) : (
          <LogIn className="size-4 text-[#ffd400]" aria-hidden="true" />
        )}
        {pending ? 'Signing in…' : 'Sign in'}
      </button>

      <p className="pt-1 text-center text-[11px] text-[#7a8f89]">
        Locks after 3 failed attempts
      </p>
    </form>
  );
}
