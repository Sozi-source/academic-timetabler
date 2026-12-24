'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { createAdminClient } from '@/lib/supabase/admin';

const transitionAttachmentSchema = z.object({
  entries: z
    .array(
      z.object({
        studentId: z.uuid(),
        targetStageId: z.uuid().nullable().optional(),
      }),
    )
    .min(1, 'Select at least one approved student to transition to attachment.')
    .max(500),
});

export type TransitionStudentsToAttachmentInput = z.infer<typeof transitionAttachmentSchema>;

/**
 * Transitions HOD-approved students to the `attachment` academic phase and
 * optionally advances their `current_stage_id` to their curriculum attachment stage.
 * Respects the global WorkingSemesterSwitcher:
 * - Planned period: writes ONLY to `student_period_statuses` (leaves live `public.students` untouched).
 * - Active period: writes to both `public.students` and `student_period_statuses`.
 * - Archived period: rejected (read-only).
 */
export async function transitionStudentsToAttachmentAction(
  input: TransitionStudentsToAttachmentInput,
): Promise<{ ok: true; updatedCount: number } | { ok: false; message: string }> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) {
    return { ok: false, message: 'No active working department selected.' };
  }

  const parsed = transitionAttachmentSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, message: parsed.error.issues[0]?.message || 'Invalid attachment transition payload.' };
  }

  const workingContext = await getWorkingAcademicPeriodContext();
  const workingPeriod = workingContext.workingPeriod;
  if (workingPeriod?.status === 'archived') {
    return { ok: false, message: 'Cannot transition students in an archived period.' };
  }

  const admin = createAdminClient();
  const departmentId = profile.activeDepartmentId;
  const studentIds = [...new Set(parsed.data.entries.map((e) => e.studentId))];

  // Tenant isolation: verify all students belong to the HOD's active department.
  const { data: deptStudents, error: fetchError } = await admin
    .from('students')
    .select('id, programme_id, current_stage_id')
    .eq('department_id', departmentId)
    .in('id', studentIds);

  if (fetchError) {
    return { ok: false, message: fetchError.message || 'Unable to verify student records.' };
  }

  const studentById = new Map((deptStudents ?? []).map((s) => [s.id, s]));
  const validEntries = parsed.data.entries.filter((e) => studentById.has(e.studentId));
  if (validEntries.length === 0) {
    return { ok: false, message: 'No matching students were found in your active department.' };
  }

  const now = new Date().toISOString();
  let updatedCount = 0;

  if (workingPeriod) {
    const snapshotRows = validEntries.map((entry) => {
      const current = studentById.get(entry.studentId);
      return {
        department_id: departmentId,
        academic_period_id: workingPeriod.id,
        student_id: entry.studentId,
        lifecycle_status: 'active' as const,
        academic_phase: 'attachment' as const,
        current_stage_id: entry.targetStageId ?? current?.current_stage_id ?? null,
        source: 'rollover' as const,
        updated_by: profile.id,
        updated_at: now,
      };
    });

    const { error: snapError } = await admin
      .from('student_period_statuses')
      .upsert(snapshotRows, { onConflict: 'student_id,academic_period_id' });

    if (snapError) {
      return { ok: false, message: snapError.message || 'Unable to transition students to attachment.' };
    }

    updatedCount = validEntries.length;

    // Only mutate live `public.students` when targeting the live active period.
    if (workingPeriod.status === 'active') {
      const byStage = new Map<string | null, string[]>();
      for (const entry of validEntries) {
        const key = entry.targetStageId ?? null;
        const list = byStage.get(key) ?? [];
        list.push(entry.studentId);
        byStage.set(key, list);
      }

      for (const [targetStageId, ids] of byStage.entries()) {
        const payload: {
          academic_phase: 'attachment';
          lifecycle_status: 'active';
          updated_at: string;
          current_stage_id?: string;
        } = {
          academic_phase: 'attachment',
          lifecycle_status: 'active',
          updated_at: now,
        };
        if (targetStageId) {
          payload.current_stage_id = targetStageId;
        }

        const { error: updateError } = await admin
          .from('students')
          .update(payload)
          .eq('department_id', departmentId)
          .in('id', ids);

        if (updateError) {
          return { ok: false, message: updateError.message || 'Unable to update live student records.' };
        }
      }
    }
  } else {
    const byStage = new Map<string | null, string[]>();
    for (const entry of validEntries) {
      const key = entry.targetStageId ?? null;
      const list = byStage.get(key) ?? [];
      list.push(entry.studentId);
      byStage.set(key, list);
    }

    for (const [targetStageId, ids] of byStage.entries()) {
      const payload: {
        academic_phase: 'attachment';
        lifecycle_status: 'active';
        updated_at: string;
        current_stage_id?: string;
      } = {
        academic_phase: 'attachment',
        lifecycle_status: 'active',
        updated_at: now,
      };
      if (targetStageId) {
        payload.current_stage_id = targetStageId;
      }

      const { error: updateError } = await admin
        .from('students')
        .update(payload)
        .eq('department_id', departmentId)
        .in('id', ids);

      if (updateError) {
        return { ok: false, message: updateError.message || 'Unable to transition students to attachment.' };
      }
      updatedCount += ids.length;
    }
  }

  revalidatePath('/students');
  revalidatePath('/students/registry');
  revalidatePath('/students/status');
  revalidatePath('/students/reports');
  revalidatePath('/students/rollover');
  revalidatePath('/students/attachment');
  return { ok: true, updatedCount };
}
