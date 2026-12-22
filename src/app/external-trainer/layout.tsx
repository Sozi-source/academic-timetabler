import type { ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { redirect } from 'next/navigation';

import { logoutAction } from '@/features/auth/actions';
import { getAuthenticatedProfile } from '@/features/auth/queries';
import { ExternalTrainerForceCodeChange } from '@/features/trainer-access/external-trainer-force-code-change';
import { ExternalTrainerShell } from '@/features/trainer-access/external-trainer-shell';
import { createAdminClient } from '@/lib/supabase/admin';

export default async function ExternalTrainerLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const profile = await getAuthenticatedProfile();

  if (!profile) {
    redirect('/external-trainer/login');
  }

  if (profile.role !== 'trainer') {
    redirect('/unauthorized');
  }

  const admin = createAdminClient({ timeoutMs: 10_000 });
  const { data: trainer } = await admin
    .from('trainers')
    .select('id')
    .eq('profile_id', profile.id)
    .eq('is_active', true)
    .maybeSingle();

  let mustChangeCode = false;
  let isLocked = false;

  if (trainer?.id) {
    const { data: pinRecord } = await admin
      .from('external_trainer_access_pins')
      .select('must_change_code,locked_at')
      .eq('trainer_id', trainer.id)
      .maybeSingle();

    mustChangeCode = Boolean(pinRecord?.must_change_code);
    isLocked = Boolean(pinRecord?.locked_at);
  }

  return (
    <ExternalTrainerShell trainerName={profile.fullName}>
      {isLocked ? (
        <section className="mx-auto max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <span className="mx-auto flex size-11 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
            <Lock className="size-5" aria-hidden="true" />
          </span>
          <h1 className="mt-4 text-lg font-bold text-text-primary">Account locked</h1>
          <p className="mt-2 text-xs leading-5 text-text-secondary">
            This account has been locked after 3 failed sign-in attempts. Contact your department administrator to unlock it.
          </p>
          <form action={logoutAction} className="mt-5">
            <button
              type="submit"
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-5 text-xs font-semibold text-white transition hover:bg-primary-hover"
            >
              Sign out
            </button>
          </form>
        </section>
      ) : mustChangeCode ? (
        <ExternalTrainerForceCodeChange trainerName={profile.fullName} />
      ) : (
        children
      )}
    </ExternalTrainerShell>
  );
}
