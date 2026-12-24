'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireHodAccess } from '@/features/auth/authorization';
import { createClient } from '@/lib/supabase/server';

const rolloverIdsSchema = z.object({
  studentIds: z.array(z.uuid()).min(1, 'Select at least one student.').max(1000),
  note: z.string().trim().max(2000).optional(),
  academicPeriodId: z.uuid().nullable().optional(),
});

export interface RolloverActionResult {
  success: boolean;
  message: string;
}

function revalidateRolloverPaths() {
  revalidatePath('/students');
  revalidatePath('/students/registry');
  revalidatePath('/students/status');
  revalidatePath('/students/rollover');
  revalidatePath('/students/attachment');
  revalidatePath('/students/lifecycle-progression');
  revalidatePath('/students/reports');
  revalidatePath('/students/unit-registration');
}

function mapRpcError(message?: string): string {
  if (message?.includes('Only an HOD') || message?.includes('42501')) {
    return 'You do not have permission to update one or more selected students.';
  }
  return message || 'The rollover update could not be completed.';
}

async function runPeriodStatusBatch(
  studentIds: string[],
  academicPeriodId: string | null | undefined,
  targetStatus: string,
  note: string,
) {
  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);

  if (academicPeriodId) {
    return supabase.rpc('batch_set_student_period_status', {
      target_student_ids: studentIds,
      target_academic_period_id: academicPeriodId,
      target_status: targetStatus,
      effective_date: today,
      progression_note: note,
      status_source: 'rollover',
    });
  }

  return supabase.rpc('batch_set_student_status', {
    target_student_ids: studentIds,
    target_status: targetStatus,
    effective_date: today,
    progression_note: note,
  });
}

export async function confirmRolloverCompleteAction(input: {
  studentIds: string[];
  note?: string;
  academicPeriodId?: string | null;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student to mark completed.',
    };
  }

  const { data, error } = await runPeriodStatusBatch(
    parsed.data.studentIds,
    parsed.data.academicPeriodId,
    'completed',
    parsed.data.note || 'Completed final attachment (semester rollover review)',
  );

  if (error) {
    return { success: false, message: mapRpcError(error.message) };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const updatedCount = Number(result.updated_count ?? 0);
  const skippedCount = Number(result.skipped_count ?? 0);

  revalidateRolloverPaths();

  return {
    success: true,
    message: `Marked ${updatedCount} student${updatedCount === 1 ? '' : 's'} as Completed${skippedCount > 0 ? ` (${skippedCount} skipped)` : ''}.`,
  };
}

export async function confirmRolloverReturnFromAttachmentAction(input: {
  studentIds: string[];
  note?: string;
  academicPeriodId?: string | null;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student to return to class.',
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const note = parsed.data.note || 'Returned from attachment (semester rollover review)';

  const { data, error } = parsed.data.academicPeriodId
    ? await supabase.rpc('rollover_return_from_attachment_for_period', {
        target_student_ids: parsed.data.studentIds,
        target_academic_period_id: parsed.data.academicPeriodId,
        effective_date: today,
        progression_note: note,
      })
    : await supabase.rpc('rollover_return_from_attachment', {
        target_student_ids: parsed.data.studentIds,
        effective_date: today,
        progression_note: note,
      });

  if (error) {
    return { success: false, message: mapRpcError(error.message) };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const returnedCount = Number(result.returned_count ?? 0);
  const advancedCount = Number(result.stage_advanced_count ?? 0);
  const skippedCount = Number(result.skipped_count ?? 0);

  revalidateRolloverPaths();

  return {
    success: true,
    message: `Returned ${returnedCount} student${returnedCount === 1 ? '' : 's'} to In Class${advancedCount > 0 ? ` (${advancedCount} stage-advanced)` : ''}${skippedCount > 0 ? `, ${skippedCount} skipped` : ''}.`,
  };
}

export async function confirmRolloverReturnKeepStageAction(input: {
  studentIds: string[];
  note?: string;
  academicPeriodId?: string | null;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student to return to class.',
    };
  }

  const { data, error } = await runPeriodStatusBatch(
    parsed.data.studentIds,
    parsed.data.academicPeriodId,
    'in_class',
    parsed.data.note || 'Returned from attachment keeping current stage (semester rollover review)',
  );

  if (error) {
    return { success: false, message: mapRpcError(error.message) };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const updatedCount = Number(result.updated_count ?? 0);

  revalidateRolloverPaths();

  return {
    success: true,
    message: `Returned ${updatedCount} student${updatedCount === 1 ? '' : 's'} to In Class without changing stage.`,
  };
}

export async function confirmRolloverResumeDeferredAction(input: {
  studentIds: string[];
  note?: string;
  academicPeriodId?: string | null;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one deferred student to resume.',
    };
  }

  const { data, error } = await runPeriodStatusBatch(
    parsed.data.studentIds,
    parsed.data.academicPeriodId,
    'in_class',
    parsed.data.note || 'Resumed from deferral (semester rollover review)',
  );

  if (error) {
    return { success: false, message: mapRpcError(error.message) };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const updatedCount = Number(result.updated_count ?? 0);
  const skippedCount = Number(result.skipped_count ?? 0);

  revalidateRolloverPaths();

  return {
    success: true,
    message: `Resumed ${updatedCount} deferred student${updatedCount === 1 ? '' : 's'} to In Class${skippedCount > 0 ? ` (${skippedCount} skipped)` : ''}.`,
  };
}

export async function confirmRolloverPlaceOnAttachmentAction(input: {
  studentIds: string[];
  note?: string;
  academicPeriodId?: string | null;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student.',
    };
  }

  const { data, error } = await runPeriodStatusBatch(
    parsed.data.studentIds,
    parsed.data.academicPeriodId,
    'on_attachment',
    parsed.data.note || 'Placed on attachment (semester rollover review)',
  );

  if (error) {
    return { success: false, message: mapRpcError(error.message) };
  }

  const result = (data && typeof data === 'object' ? data : {}) as Record<string, unknown>;
  const updatedCount = Number(result.updated_count ?? 0);

  revalidateRolloverPaths();

  return {
    success: true,
    message: `Placed ${updatedCount} student${updatedCount === 1 ? '' : 's'} On Attachment.`,
  };
}
