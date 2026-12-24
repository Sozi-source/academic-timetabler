'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireHodAccess } from '@/features/auth/authorization';
import { createClient } from '@/lib/supabase/server';

const rolloverIdsSchema = z.object({
  studentIds: z.array(z.uuid()).min(1, 'Select at least one student.').max(1000),
  note: z.string().trim().max(2000).optional(),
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

export async function confirmRolloverCompleteAction(input: {
  studentIds: string[];
  note?: string;
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student to mark completed.',
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase.rpc('batch_set_student_status', {
    target_student_ids: parsed.data.studentIds,
    target_status: 'completed',
    effective_date: today,
    progression_note: parsed.data.note || 'Completed final attachment (semester rollover review)',
  });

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
  const { data, error } = await supabase.rpc('rollover_return_from_attachment', {
    target_student_ids: parsed.data.studentIds,
    effective_date: today,
    progression_note: parsed.data.note || 'Returned from attachment (semester rollover review)',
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
  const { data, error } = await supabase.rpc('batch_set_student_status', {
    target_student_ids: parsed.data.studentIds,
    target_status: 'in_class',
    effective_date: today,
    progression_note:
      parsed.data.note || 'Returned from attachment keeping current stage (semester rollover review)',
  });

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
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one deferred student to resume.',
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase.rpc('batch_set_student_status', {
    target_student_ids: parsed.data.studentIds,
    target_status: 'in_class',
    effective_date: today,
    progression_note: parsed.data.note || 'Resumed from deferral (semester rollover review)',
  });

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
}): Promise<RolloverActionResult> {
  await requireHodAccess();

  const parsed = rolloverIdsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      success: false,
      message: parsed.error.issues[0]?.message ?? 'Select at least one student.',
    };
  }

  const supabase = await createClient();
  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase.rpc('batch_set_student_status', {
    target_student_ids: parsed.data.studentIds,
    target_status: 'on_attachment',
    effective_date: today,
    progression_note: parsed.data.note || 'Placed on attachment (semester rollover review)',
  });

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
