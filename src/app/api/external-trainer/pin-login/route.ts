import { createHmac } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';

import { verifyExternalTrainerCredential } from '@/features/trainer-access/external-trainer-credential';
import {
  createExternalTrainerSessionToken,
  externalTrainerSessionCookieName,
} from '@/features/trainer-access/external-trainer-session';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { getServerEnvironment } from '@/lib/validation/environment';

const MAX_FAILED_ATTEMPTS = 3;

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  pin: z.string().min(4).max(32),
});

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const parsed = loginSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { message: 'Enter your registered email and exact uppercase staff number (or access code).' },
      { status: 400 },
    );
  }

  const normalizedEmail = parsed.data.email.toLowerCase();
  const credential = parsed.data.pin;

  const admin = createAdminClient({ timeoutMs: 15_000 });
  const forwardedFor = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const clientAddress = forwardedFor || request.headers.get('x-real-ip') || 'unknown';
  const environment = getServerEnvironment();
  const attemptKey = createHmac('sha256', environment.SUPABASE_SERVICE_ROLE_KEY)
    .update(clientAddress)
    .digest('hex');

  const { data: allowed, error: attemptError } = await admin.rpc(
    'consume_external_trainer_pin_login_attempt',
    { target_key_hash: attemptKey },
  );
  if (attemptError) {
    return NextResponse.json({ message: 'Sign-in is temporarily unavailable.' }, { status: 503 });
  }
  if (!allowed) {
    return NextResponse.json({ message: 'Too many attempts from this device. Try again in 15 minutes.' }, { status: 429 });
  }

  // Look up active trainer profile by email (excludes HOD / system_admin).
  const { data: profile, error: profileError } = await admin
    .from('profiles')
    .select('id,email,role,is_active')
    .ilike('email', normalizedEmail)
    .eq('role', 'trainer')
    .eq('is_active', true)
    .maybeSingle();

  if (profileError || !profile?.email) {
    return NextResponse.json({ message: 'Invalid email or access code.' }, { status: 401 });
  }

  const { data: trainer, error: trainerError } = await admin
    .from('trainers')
    .select('id,profile_id,staff_number,is_active')
    .eq('profile_id', profile.id)
    .eq('is_active', true)
    .maybeSingle();

  if (trainerError || !trainer?.id) {
    return NextResponse.json({ message: 'Invalid email or access code.' }, { status: 401 });
  }

  const { data: pinRecord, error: pinError } = await admin
    .from('external_trainer_access_pins')
    .select('trainer_id,pin_hash,must_change_code,failed_attempts,locked_at')
    .eq('trainer_id', trainer.id)
    .maybeSingle();

  if (pinError || !pinRecord) {
    return NextResponse.json(
      { message: 'External access is not enabled for this account. Contact your department administrator.' },
      { status: 401 },
    );
  }

  if (pinRecord.locked_at) {
    return NextResponse.json(
      {
        locked: true,
        message: 'This account is locked after 3 failed sign-in attempts. Contact your department administrator to unlock it.',
      },
      { status: 423 },
    );
  }

  const matches = verifyExternalTrainerCredential(credential, pinRecord.pin_hash);
  if (!matches) {
    const { data: attemptRows } = await admin.rpc(
      'record_external_trainer_failed_attempt',
      { target_trainer_id: trainer.id },
    );
    const updated = Array.isArray(attemptRows) ? attemptRows[0] : attemptRows;
    const failedAttempts = Number(updated?.failed_attempts ?? pinRecord.failed_attempts + 1);
    const isLocked = Boolean(updated?.is_locked ?? failedAttempts >= MAX_FAILED_ATTEMPTS);

    if (isLocked) {
      return NextResponse.json(
        {
          locked: true,
          message: 'Account locked after 3 failed sign-in attempts. Contact your department administrator to unlock it.',
        },
        { status: 423 },
      );
    }

    const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - failedAttempts);
    return NextResponse.json(
      {
        remainingAttempts: remaining,
        message: `Invalid email or access code. ${remaining} attempt${remaining === 1 ? '' : 's'} remaining before this account is locked.`,
      },
      { status: 401 },
    );
  }

  // Successful credential match — clear IP limiter and reset consecutive failures.
  await Promise.all([
    admin.from('external_trainer_pin_login_attempts').delete().eq('key_hash', attemptKey),
    admin.rpc('reset_external_trainer_failed_attempts', { target_trainer_id: trainer.id }),
  ]);

  const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
    type: 'magiclink',
    email: profile.email,
    options: { redirectTo: new URL('/auth/callback?next=/external-trainer', request.url).toString() },
  });

  if (linkError || !linkData.properties.hashed_token) {
    console.error('[external-login] generateLink failed:', linkError);
    return NextResponse.json({ message: 'Unable to sign in right now. Please try again.' }, { status: 503 });
  }

  const supabase = await createClient();
  const { data: sessionData, error: sessionError } = await supabase.auth.verifyOtp({
    token_hash: linkData.properties.hashed_token,
    type: 'magiclink',
  });

  if (sessionError || !sessionData.user) {
    console.error('[external-login] verifyOtp failed:', sessionError);
    return NextResponse.json(
      { message: 'Credentials accepted, but sign-in could not be completed. Please contact the department.' },
      { status: 503 },
    );
  }

  const response = NextResponse.json({
    success: true,
    mustChangeCode: Boolean(pinRecord.must_change_code),
  });
  response.cookies.set(
    externalTrainerSessionCookieName,
    createExternalTrainerSessionToken(profile.id),
    {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    },
  );

  return response;
}
