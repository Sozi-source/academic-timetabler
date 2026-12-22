import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

import type {
  TrainerAccessRecord,
  TrainerAccessState,
} from './types';

interface TrainerAccessRow {
  trainer_id: string;
  full_name: string;
  email: string | null;
  trainer_active: boolean;
  linked_profile_id: string | null;
  matched_profile_id: string | null;
  profile_role: string | null;
  profile_active: boolean | null;
  access_state: string;
}

interface ExternalPinMetaRow {
  trainer_id: string;
  must_change_code: boolean | null;
  failed_attempts: number | null;
  locked_at: string | null;
}

const validStates =
  new Set<TrainerAccessState>([
    'linked',
    'ready_to_link',
    'account_required',
    'administrative_profile',
    'email_required',
    'inactive',
    'review',
  ]);

function accessState(
  value: string,
): TrainerAccessState {
  return validStates.has(
    value as
      TrainerAccessState,
  )
    ? value as
        TrainerAccessState
    : 'review';
}

export async function getTrainerAccessRegister():
Promise<TrainerAccessRecord[]> {
  const supabase =
    await createClient();

  const {
    data,
    error,
  } =
    await supabase.rpc(
      'get_trainer_access_register',
    );

  if (error) {
    throw new Error(
      `Unable to load trainer access: ${error.message}`,
    );
  }

  const rows = (data ?? []) as TrainerAccessRow[];
  const trainerIds = rows.map((row) => row.trainer_id);

  const pinMetaByTrainerId = new Map<string, ExternalPinMetaRow>();
  if (trainerIds.length > 0) {
    try {
      const admin = createAdminClient({ timeoutMs: 10_000 });
      const { data: pinRows } = await admin
        .from('external_trainer_access_pins')
        .select('trainer_id,must_change_code,failed_attempts,locked_at')
        .in('trainer_id', trainerIds);

      for (const pinRow of (pinRows ?? []) as ExternalPinMetaRow[]) {
        pinMetaByTrainerId.set(pinRow.trainer_id, pinRow);
      }
    } catch {
      // Non-blocking: access table still renders if pin metadata query fails.
    }
  }

  return rows.map((row) => {
    const pinMeta = pinMetaByTrainerId.get(row.trainer_id);
    return {
      trainerId: row.trainer_id,
      fullName: row.full_name,
      email: row.email,
      trainerActive: row.trainer_active,
      linkedProfileId: row.linked_profile_id,
      matchedProfileId: row.matched_profile_id,
      profileRole: row.profile_role,
      profileActive: row.profile_active,
      accessState: accessState(row.access_state),
      externalPinHasRecord: Boolean(pinMeta),
      externalPinLocked: Boolean(pinMeta?.locked_at),
      externalPinFailedAttempts: Number(pinMeta?.failed_attempts ?? 0),
      externalPinMustChange: Boolean(pinMeta?.must_change_code),
      externalPinLockedAt: pinMeta?.locked_at ?? null,
    };
  });
}
