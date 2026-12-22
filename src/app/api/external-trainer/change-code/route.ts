import { NextResponse } from 'next/server';
import { z } from 'zod';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { hashExternalTrainerCode } from '@/features/trainer-access/external-trainer-credential';
import { createAdminClient } from '@/lib/supabase/admin';

const changeCodeSchema = z
  .object({
    newCode: z
      .string()
      .regex(/^\d{6,16}$/, 'Enter a numeric code with at least 6 digits (up to 16 digits).'),
    confirmCode: z.string(),
  })
  .refine((data) => data.newCode === data.confirmCode, {
    message: 'The two codes do not match.',
    path: ['confirmCode'],
  });

export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  const profile = await getAuthenticatedProfile();
  if (!profile || profile.role !== 'trainer') {
    return NextResponse.json({ message: 'Please sign in first.' }, { status: 401 });
  }

  const parsed = changeCodeSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? 'Please enter a valid 6+ digit numeric code.';
    return NextResponse.json({ message: firstIssue }, { status: 400 });
  }

  const admin = createAdminClient({ timeoutMs: 15_000 });
  const { data: trainer, error: trainerError } = await admin
    .from('trainers')
    .select('id,staff_number,is_active')
    .eq('profile_id', profile.id)
    .eq('is_active', true)
    .maybeSingle();

  if (trainerError || !trainer?.id) {
    return NextResponse.json({ message: 'Active trainer record not found.' }, { status: 404 });
  }

  const { data: pinRecord, error: pinError } = await admin
    .from('external_trainer_access_pins')
    .select('trainer_id,locked_at')
    .eq('trainer_id', trainer.id)
    .maybeSingle();

  if (pinError || !pinRecord) {
    return NextResponse.json({ message: 'External trainer access record not found.' }, { status: 404 });
  }

  if (pinRecord.locked_at) {
    return NextResponse.json(
      { message: 'This account is locked. Contact your department administrator to unlock it.' },
      { status: 423 },
    );
  }

  if (trainer.staff_number && parsed.data.newCode === trainer.staff_number.trim()) {
    return NextResponse.json(
      { message: 'Your new code cannot be the same as your staff number.' },
      { status: 400 },
    );
  }

  const newHash = hashExternalTrainerCode(parsed.data.newCode);
  const nowIso = new Date().toISOString();
  const { error: updateError } = await admin
    .from('external_trainer_access_pins')
    .update({
      pin_hash: newHash,
      must_change_code: false,
      failed_attempts: 0,
      locked_at: null,
      locked_reason: null,
      credential_changed_at: nowIso,
      updated_at: nowIso,
    })
    .eq('trainer_id', trainer.id);

  if (updateError) {
    console.error('[change-code] update failed:', updateError);
    return NextResponse.json({ message: 'Unable to save your new access code. Please try again.' }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
