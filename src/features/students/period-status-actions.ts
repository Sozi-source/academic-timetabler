'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireHodAccess } from '@/features/auth/authorization';
import { createClient } from '@/lib/supabase/server';

const initializeSchema = z.object({
  targetPeriodId: z.uuid(),
  sourcePeriodId: z.uuid().nullable().optional(),
  includeHistorical: z.boolean().optional(),
});

export async function initializeStudentPeriodStatusesAction(input: {
  targetPeriodId: string;
  sourcePeriodId?: string | null;
  includeHistorical?: boolean;
}): Promise<{ success: boolean; message: string; insertedCount?: number }> {
  await requireHodAccess();

  const parsed = initializeSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, message: 'Invalid academic period selected.' };
  }

  const supabase = await createClient();
  const { data, error } = await supabase.rpc('initialize_student_period_statuses', {
    target_academic_period_id: parsed.data.targetPeriodId,
    source_academic_period_id: parsed.data.sourcePeriodId ?? null,
    include_historical: parsed.data.includeHistorical ?? false,
  });

  if (error) {
    return {
      success: false,
      message: error.message || 'Unable to initialize student statuses for this period.',
    };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const insertedCount = Number(result.inserted_count ?? 0);

  revalidatePath('/students');
  revalidatePath('/students/registry');
  revalidatePath('/students/status');
  revalidatePath('/students/reports');
  revalidatePath('/students/rollover');

  return {
    success: true,
    message: `Initialized ${insertedCount} student${insertedCount === 1 ? '' : 's'} for this semester.`,
    insertedCount,
  };
}
