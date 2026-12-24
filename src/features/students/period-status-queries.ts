import 'server-only';

import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';

import { getStudents, getStudentSummary } from './queries';
import type { StudentAcademicPhase, StudentLifecycleStatus, StudentRow, StudentSummary } from './types';

export interface PeriodStudentData {
  students: StudentRow[];
  summary: StudentSummary;
  isInitialized: boolean;
  isSnapshotBacked: boolean;
  migrationPending: boolean;
}

function isMissingTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('student_period_statuses')
  );
}

function summarizeRows(
  rows: Array<{ lifecycle_status: string; academic_phase: string | null }>,
): StudentSummary {
  return {
    total: rows.length,
    inClass: rows.filter(
      (row) =>
        (row.lifecycle_status === 'active' || row.lifecycle_status === 'admitted') &&
        row.academic_phase !== 'attachment',
    ).length,
    onAttachment: rows.filter(
      (row) =>
        (row.lifecycle_status === 'active' || row.lifecycle_status === 'admitted') &&
        row.academic_phase === 'attachment',
    ).length,
    deferred: rows.filter((row) => row.lifecycle_status === 'deferred').length,
    droppedOut: rows.filter((row) => row.lifecycle_status === 'dropped_out').length,
    completed: rows.filter((row) => row.lifecycle_status === 'completed').length,
    graduated: rows.filter((row) => row.lifecycle_status === 'graduated').length,
  };
}

/**
 * Loads student statuses strictly scoped to the given academic period.
 * - If the period has rows in `student_period_statuses`, returns ONLY those rows
 *   with that period's lifecycle_status, academic_phase, and current_stage_id.
 * - If a non-live (planned/archived) period has NO snapshot rows yet, returns an
 *   empty list with `isInitialized: false` so previous-period data never leaks in.
 * - If the live period has no snapshot rows yet (or the table isn't migrated yet),
 *   falls back safely to `public.students`.
 */
export const getPeriodStudentData = cache(
  async (academicPeriodId: string | null, periodStatus: string | null): Promise<PeriodStudentData> => {
    if (!academicPeriodId) {
      const [students, summary] = await Promise.all([getStudents(), getStudentSummary()]);
      return {
        students,
        summary,
        isInitialized: true,
        isSnapshotBacked: false,
        migrationPending: false,
      };
    }

    const supabase = await createClient();
    const { data: snapshots, error: snapError } = await supabase
      .from('student_period_statuses')
      .select('student_id, lifecycle_status, academic_phase, current_stage_id')
      .eq('academic_period_id', academicPeriodId);

    if (snapError) {
      if (isMissingTableError(snapError)) {
        const [students, summary] = await Promise.all([getStudents(), getStudentSummary()]);
        return {
          students,
          summary,
          isInitialized: true,
          isSnapshotBacked: false,
          migrationPending: true,
        };
      }
      throw new Error(`Unable to load semester student statuses: ${snapError.message}`);
    }

    const snapshotRows = snapshots ?? [];

    if (snapshotRows.length === 0) {
      if (periodStatus === 'active') {
        const [students, summary] = await Promise.all([getStudents(), getStudentSummary()]);
        return {
          students,
          summary,
          isInitialized: true,
          isSnapshotBacked: false,
          migrationPending: false,
        };
      }

      return {
        students: [],
        summary: summarizeRows([]),
        isInitialized: false,
        isSnapshotBacked: true,
        migrationPending: false,
      };
    }

    const snapByStudent = new Map(snapshotRows.map((row) => [row.student_id, row]));
    const stageIds = [
      ...new Set(
        snapshotRows
          .map((r) => r.current_stage_id)
          .filter((id): id is string => typeof id === 'string' && id.length > 0),
      ),
    ];

    const [allStudents, stagesRes, reportingRes] = await Promise.all([
      getStudents(),
      stageIds.length > 0
        ? supabase.from('programme_stages').select('id, sequence_number').in('id', stageIds)
        : Promise.resolve({ data: [], error: null }),
      supabase
        .from('student_period_reporting')
        .select('student_id, reporting_status')
        .eq('academic_period_id', academicPeriodId)
        .in('student_id', [...snapByStudent.keys()]),
    ]);

    const stageSeqById = new Map(
      (stagesRes.data ?? []).map((st) => [st.id, st.sequence_number]),
    );
    const reportingByStudent = new Map<string, NonNullable<StudentRow['reporting_status']>>();
    for (const rep of reportingRes.data ?? []) {
      if (
        rep.reporting_status === 'reported' ||
        rep.reporting_status === 'deferred' ||
        rep.reporting_status === 'dropped_out'
      ) {
        reportingByStudent.set(rep.student_id, rep.reporting_status);
      } else {
        reportingByStudent.set(rep.student_id, 'pending');
      }
    }

    const scopedStudents: StudentRow[] = [];
    for (const student of allStudents) {
      const snap = snapByStudent.get(student.id);
      if (!snap) continue;

      const stageSeq = snap.current_stage_id
        ? stageSeqById.get(snap.current_stage_id) ?? null
        : null;

      scopedStudents.push({
        ...student,
        lifecycle_status: snap.lifecycle_status as StudentLifecycleStatus,
        academic_phase: snap.academic_phase as StudentAcademicPhase,
        reporting_status: reportingByStudent.get(student.id) ?? 'pending',
        current_stage_sequence_number: stageSeq,
      } as StudentRow);
    }

    return {
      students: scopedStudents,
      summary: summarizeRows(scopedStudents),
      isInitialized: true,
      isSnapshotBacked: true,
      migrationPending: false,
    };
  },
);
