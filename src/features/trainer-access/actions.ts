'use server';

import {
  revalidatePath,
} from 'next/cache';
import { randomBytes, randomInt, createHash } from 'node:crypto';
import {
  z,
} from 'zod';

import {
  requireHodAccess,
} from '@/features/auth/authorization';
import {
  createClient,
} from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { hashLegacySha256 } from './external-trainer-credential';

import type {
  TrainerAccessActionState,
  TrainerAccessPinGrant,
} from './types';

const trainerIdSchema =
  z.uuid();

function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs: number,
): Promise<T> {
  return new Promise((resolve, reject) => {
    const timeoutId = setTimeout(
      () => reject(new Error('The access request timed out.')),
      timeoutMs,
    );

    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timeoutId);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timeoutId);
        reject(error);
      },
    );
  });
}

export async function provisionTrainerAccessAction(
  _previousState:
    TrainerAccessActionState,
  formData: FormData,
): Promise<TrainerAccessActionState> {
  await requireHodAccess();

  const parsed =
    trainerIdSchema.safeParse(
      formData.get(
        'trainerId',
      ),
    );

  if (!parsed.success) {
    return {
      status:
        'error',
      message:
        'Invalid trainer.',
    };
  }

  const supabase =
    await createClient();

  const {
    error,
  } =
    await supabase.rpc(
      'provision_trainer_access',
      {
        target_trainer_id:
          parsed.data,
      },
    );

  if (error) {
    return {
      status:
        'error',
      message:
        error.message,
    };
  }

  revalidatePath(
    '/timetable/trainers',
  );

  revalidatePath(
    '/trainers',
  );

  revalidatePath(
    '/trainers/access',
  );

  return {
    status:
      'success',
    message:
      'Staff access linked.',
  };
}

export async function generateTrainerAccessPinAction(
  _previousState: TrainerAccessActionState,
  formData: FormData,
): Promise<TrainerAccessActionState> {
  try {
    return await generateTrainerAccessPin(formData, {
      allowCrossDepartment: true,
    });
  } catch (error: unknown) {
    console.error('[generateTrainerAccessPinAction] failed:', error);
    return { status: 'error', message: 'PIN generation could not be completed. Please try again.' };
  }
}

export async function generateTrainerAccessPinsBulkAction(
  _previousState: TrainerAccessActionState,
  formData: FormData,
): Promise<TrainerAccessActionState> {
  try {
    const hod = await requireHodAccess();
    const parsed = z.array(trainerIdSchema).min(1).max(250).safeParse(formData.getAll('trainerId'));
    if (!parsed.success) {
      return { status: 'error', message: 'Select between 1 and 250 eligible trainers.' };
    }

    const trainerIds = [...new Set(parsed.data)];
    if (trainerIds.length !== parsed.data.length) {
      return { status: 'error', message: 'Duplicate trainers were included. Refresh and try again.' };
    }

    const admin = createAdminClient({ timeoutMs: 15_000 });
    const trainerQuery = admin
      .from('trainers')
      .select('id,full_name,email,profile_id,is_active,department_id')
      .in('id', trainerIds);

    const { data: selectedTrainers, error: trainerError } = await trainerQuery;
    if (trainerError) return { status: 'error', message: 'Unable to load the selected trainers.' };
    if (!selectedTrainers || selectedTrainers.length === 0) {
      return { status: 'error', message: 'No selected trainers are available in the app.' };
    }

    const eligibleTrainers = selectedTrainers.filter(
      (trainer) => trainer.is_active && Boolean(trainer.email?.trim()),
    );
    if (eligibleTrainers.length === 0) {
      return { status: 'error', message: 'The selected trainers need an active record and registered email.' };
    }

    const results = await mapWithConcurrency(eligibleTrainers, 4, async (trainer) => {
      const trainerFormData = new FormData();
      trainerFormData.set('trainerId', trainer.id);
      const result = await generateTrainerAccessPin(trainerFormData, {
        hod,
        replaceExisting: true,
        allowCrossDepartment: true,
      });

      if (result.status !== 'success' || !result.pin || !trainer.email) {
        return {
          pin: null,
          error: { trainerName: trainer.full_name, message: result.message ?? 'Unable to generate PIN.' },
        };
      }

      const grant: TrainerAccessPinGrant = {
        trainerId: trainer.id,
        fullName: trainer.full_name,
        email: trainer.email.trim(),
        pin: result.pin,
      };
      return { pin: grant, error: null };
    });

    const pins = results.flatMap((result) => result.pin ? [result.pin] : []);
    const pinErrors = results.flatMap((result) => result.error ? [result.error] : []);

    return {
      status: pins.length > 0 ? 'success' : 'error',
      message: pins.length > 0
        ? `Generated or replaced ${pins.length} PIN${pins.length === 1 ? '' : 's'}. Previous PINs for these trainers are no longer valid.`
        : 'No PINs were generated. Existing PINs remain valid for trainers whose generation failed.',
      pins,
      pinErrors,
    };
  } catch (error: unknown) {
    console.error('[generateTrainerAccessPinsBulkAction] failed:', error);
    return { status: 'error', message: 'Bulk PIN generation could not be completed. Please try again.' };
  }
}

async function generateTrainerAccessPin(
  formData: FormData,
  options: {
    hod?: Awaited<ReturnType<typeof requireHodAccess>>;
    replaceExisting?: boolean;
    allowCrossDepartment?: boolean;
  } = {},
): Promise<TrainerAccessActionState> {
  const hod = options.hod ?? await requireHodAccess();
  const parsed = trainerIdSchema.safeParse(formData.get('trainerId'));
  if (!parsed.success) return { status: 'error', message: 'Invalid trainer.' };

  const admin = createAdminClient({ timeoutMs: 15_000 });
  const { data: trainer, error: trainerError } = await admin
    .from('trainers')
    .select('id,full_name,email,profile_id,is_active,department_id')
    .eq('id', parsed.data)
    .maybeSingle();

  if (trainerError || !trainer) return { status: 'error', message: 'Trainer not found.' };
  if (!options.allowCrossDepartment && hod.role !== 'system_admin' && trainer.department_id !== hod.activeDepartmentId) {
    return { status: 'error', message: 'You cannot manage access for this department.' };
  }
  if (!trainer.is_active || !trainer.email?.trim()) {
    return { status: 'error', message: 'An active trainer with a registered email is required.' };
  }

  let profileId = trainer.profile_id;
  let didLinkProfile = false;
  if (!profileId) {
    const { data: matchingProfile, error: profileLookupError } = await admin
      .from('profiles')
      .select('id,role,is_active')
      .ilike('email', trainer.email.trim())
      .maybeSingle();

    if (profileLookupError) return { status: 'error', message: 'Unable to check the trainer account.' };

    if (matchingProfile) {
      if (!matchingProfile.is_active || !['pending', 'trainer'].includes(matchingProfile.role)) {
        return {
          status: 'error',
          message: ['hod', 'system_admin'].includes(matchingProfile.role)
            ? 'External PINs are only available for trainer accounts, not HOD or admin accounts.'
            : 'The matching account cannot be linked as a trainer.',
        };
      }

      const supabase = await createClient();
      const { error } = await withTimeout(
        supabase.rpc('provision_trainer_access', {
          target_trainer_id: trainer.id,
        }),
        15_000,
      );
      if (error) return { status: 'error', message: error.message };
      profileId = matchingProfile.id;
      didLinkProfile = true;
    } else {
      const { data: created, error } = await admin.auth.admin.createUser({
        email: trainer.email.trim().toLowerCase(),
        password: randomBytes(32).toString('base64url'),
        email_confirm: true,
        user_metadata: { role: 'trainer', full_name: trainer.full_name },
      });
      if (error || !created.user) {
        return { status: 'error', message: error?.message ?? 'Unable to prepare trainer access.' };
      }
      profileId = created.user.id;
      didLinkProfile = true;
    }
  }

  const { data: profile, error: linkedProfileError } = await admin
    .from('profiles')
    .select('email,role,is_active')
    .eq('id', profileId)
    .maybeSingle();

  if (linkedProfileError || !profile || !profile.is_active || !profile.email) {
    return { status: 'error', message: 'Trainer account is not linked and active. Review the trainer access register.' };
  }

  if (profile.role !== 'trainer') {
    return {
      status: 'error',
      message: 'External PINs are only available for trainer accounts, not HOD or admin accounts.',
    };
  }

  const pin = randomInt(0, 100_000_000).toString().padStart(8, '0');
  const pinHash = createHash('sha256').update(pin).digest('hex');
  const nowIso = new Date().toISOString();
  const pinValues = {
    trainer_id: trainer.id,
    pin_hash: pinHash,
    issued_by: hod.id,
    must_change_code: true,
    failed_attempts: 0,
    locked_at: null,
    locked_reason: null,
    credential_changed_at: null,
    unlocked_by: hod.id,
    unlocked_at: nowIso,
    updated_at: nowIso,
  };
  const { error: pinError } = options.replaceExisting === false
    ? await admin.from('external_trainer_access_pins').insert(pinValues)
    : await admin.from('external_trainer_access_pins').upsert(pinValues, { onConflict: 'trainer_id' });

  if (pinError) return { status: 'error', message: `Unable to save trainer PIN: ${pinError.message}` };

  // Only revalidate when profile linkage actually changed so regenerating a PIN
  // for an already-linked trainer does not bounce the page or table state.
  if (didLinkProfile && !options.hod) {
    revalidatePath('/trainers/access');
  }

  return { status: 'success', message: 'Share this PIN with the trainer. It will not be shown again.', pin };
}

export async function unlockExternalTrainerAction(
  _previousState: TrainerAccessActionState,
  formData: FormData,
): Promise<TrainerAccessActionState> {
  try {
    const hod = await requireHodAccess();
    const parsed = trainerIdSchema.safeParse(formData.get('trainerId'));
    if (!parsed.success) {
      return { status: 'error', message: 'Invalid trainer.' };
    }

    const mode = formData.get('mode') === 'reset_pn' ? 'reset_pn' : 'unlock';
    const admin = createAdminClient({ timeoutMs: 15_000 });

    const { data: trainer, error: trainerError } = await admin
      .from('trainers')
      .select('id,full_name,staff_number,profile_id,is_active')
      .eq('id', parsed.data)
      .maybeSingle();

    if (trainerError || !trainer || !trainer.is_active) {
      return { status: 'error', message: 'Active trainer not found.' };
    }

    if (!trainer.profile_id) {
      return { status: 'error', message: 'Trainer does not have a linked account yet.' };
    }

    const { data: linkedProfile } = await admin
      .from('profiles')
      .select('role,is_active')
      .eq('id', trainer.profile_id)
      .maybeSingle();

    if (!linkedProfile || !linkedProfile.is_active || linkedProfile.role !== 'trainer') {
      return {
        status: 'error',
        message: 'External access actions are only available for active trainer accounts.',
      };
    }

    const nowIso = new Date().toISOString();

    if (mode === 'reset_pn') {
      const staffNumber = (trainer.staff_number ?? '').trim();
      if (!staffNumber || staffNumber !== staffNumber.toUpperCase()) {
        return {
          status: 'error',
          message: 'Trainer must have a valid uppercase staff number before resetting.',
        };
      }

      const { error: upsertError } = await admin
        .from('external_trainer_access_pins')
        .upsert(
          {
            trainer_id: trainer.id,
            pin_hash: hashLegacySha256(staffNumber),
            issued_by: hod.id,
            must_change_code: true,
            failed_attempts: 0,
            locked_at: null,
            locked_reason: null,
            credential_changed_at: null,
            unlocked_by: hod.id,
            unlocked_at: nowIso,
            updated_at: nowIso,
          },
          { onConflict: 'trainer_id' },
        );

      if (upsertError) {
        return { status: 'error', message: `Unable to reset trainer access: ${upsertError.message}` };
      }

      revalidatePath('/trainers/access');
      revalidatePath('/timetable/trainers/access');
      return {
        status: 'success',
        message: `${trainer.full_name}'s account was unlocked and reset to their exact uppercase staff number (${staffNumber}). They will be prompted to set a new 6+ digit code on sign-in.`,
      };
    }

    const { error: updateError } = await admin
      .from('external_trainer_access_pins')
      .update({
        failed_attempts: 0,
        locked_at: null,
        locked_reason: null,
        unlocked_by: hod.id,
        unlocked_at: nowIso,
        updated_at: nowIso,
      })
      .eq('trainer_id', trainer.id);

    if (updateError) {
      return { status: 'error', message: `Unable to unlock account: ${updateError.message}` };
    }

    revalidatePath('/trainers/access');
    revalidatePath('/timetable/trainers/access');
    return {
      status: 'success',
      message: `${trainer.full_name}'s account has been unlocked. Failed attempt count was reset to 0.`,
    };
  } catch (error: unknown) {
    console.error('[unlockExternalTrainerAction] failed:', error);
    return { status: 'error', message: 'Unable to update trainer lock status. Please try again.' };
  }
}

async function mapWithConcurrency<T, TResult>(
  items: T[],
  concurrency: number,
  mapItem: (item: T) => Promise<TResult>,
): Promise<TResult[]> {
  const results = new Array<TResult>(items.length);
  let nextIndex = 0;

  await Promise.all(
    Array.from({ length: Math.min(concurrency, items.length) }, async () => {
      while (nextIndex < items.length) {
        const index = nextIndex;
        nextIndex += 1;
        const item = items[index];
        if (item !== undefined) results[index] = await mapItem(item);
      }
    }),
  );

  return results;
}
