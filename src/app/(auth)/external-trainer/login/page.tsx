import type { Metadata } from 'next';
import { BookOpenCheck } from 'lucide-react';

import { ExternalTrainerPinForm } from '@/features/trainer-access/external-trainer-pin-form';

export const metadata: Metadata = {
  title: 'Trainer Sign In | Academic Planning System',
  description: 'External trainer sign-in.',
};

export default function ExternalTrainerLoginPage() {
  return (
    <main className="external-trainer relative flex min-h-screen items-center justify-center bg-[radial-gradient(ellipse_at_top,#e5f1ee_0%,#f4f7f6_55%,#f7f8f7_100%)] px-4 py-10 sm:px-6">
      <section
        className="relative w-full max-w-[24.5rem] overflow-hidden rounded-3xl border border-[#d7e5e1] bg-white px-6 pb-6 pt-7 shadow-[0_24px_60px_-16px_rgba(11,79,74,0.16)] sm:px-7 sm:pb-7 sm:pt-8"
        aria-labelledby="pin-login-title"
      >
        <span
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0b4f4a] via-[#e5bd32] to-[#0b4f4a]"
          aria-hidden="true"
        />

        <header className="mb-6 flex flex-col items-center text-center">
          <span className="flex size-12 items-center justify-center rounded-2xl bg-[#0b4f4a] text-[#ffd400] shadow-md shadow-[#0b4f4a]/20">
            <BookOpenCheck className="size-5.5" aria-hidden="true" />
          </span>
          <h1
            id="pin-login-title"
            className="mt-4 text-xl font-bold tracking-tight text-[#143731]"
          >
            Trainer Sign In
          </h1>
          <p className="mt-1 text-xs font-medium text-[#607670]">
            Human Nutrition &amp; Dietetics
          </p>
        </header>

        <ExternalTrainerPinForm />
      </section>
    </main>
  );
}
