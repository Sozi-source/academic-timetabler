import 'server-only';

import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';

import {
  evaluateGraduationEligibility,
  type KnecModuleRuleRef,
} from './graduation-eligibility';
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

function summarizeRows(rows: StudentRow[]): StudentSummary {
  const completedRows = rows.filter((row) => row.lifecycle_status === 'completed');
  const dueForGraduation = completedRows.filter(
    (row) => row.graduation_eligibility === 'due_for_graduation',
  ).length;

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
    completed: completedRows.length,
    graduated: rows.filter((row) => row.lifecycle_status === 'graduated').length,
    dueForGraduation,
    completedCourseOnly: completedRows.length - dueForGraduation,
  };
}

async function attachKnecGraduationEligibility(
  supabase: Awaited<ReturnType<typeof createClient>>,
  students: StudentRow[],
): Promise<StudentRow[]> {
  const completedIds = students
    .filter((s) => s.lifecycle_status === 'completed')
    .map((s) => s.id);

  if (completedIds.length === 0) {
    return students;
  }

  const [rulesRes, modulesRes, statusesRes] = await Promise.all([
    supabase
      .from('knec_programme_module_rules')
      .select('programme_code, module_id, requirement_role'),
    supabase
      .from('knec_modules')
      .select('id, module_code'),
    supabase
      .from('student_knec_module_statuses')
      .select('student_id, module_id, status')
      .in('student_id', completedIds)
      .in('status', ['completed', 'exempt']),
  ]);

  if (rulesRes.error || modulesRes.error || statusesRes.error) {
    return students;
  }

  const moduleCodeById = new Map(
    (modulesRes.data ?? []).map((m) => [m.id, m.module_code]),
  );

  const rules: KnecModuleRuleRef[] = (rulesRes.data ?? []).map((r) => ({
    programmeCode: r.programme_code,
    moduleId: r.module_id,
    moduleCode: moduleCodeById.get(r.module_id) ?? '',
    requirementRole: r.requirement_role,
  }));

  const passedByStudent = new Map<string, Set<string>>();
  for (const row of statusesRes.data ?? []) {
    let set = passedByStudent.get(row.student_id);
    if (!set) {
      set = new Set<string>();
      passedByStudent.set(row.student_id, set);
    }
    set.add(row.module_id);
  }

  const emptySet = new Set<string>();

  return students.map((student) => {
    if (student.lifecycle_status !== 'completed') {
      return student;
    }

    const evaluation = evaluateGraduationEligibility({
      lifecycleStatus: student.lifecycle_status,
      programmeCode: student.programme?.code,
      rules,
      passedModuleIds: passedByStudent.get(student.id) ?? emptySet,
    });

    return {
      ...student,
      graduation_eligibility: evaluation.status,
      knec_completed_count: evaluation.completedCount,
      knec_required_count: evaluation.requiredCount,
      knec_missing_modules: evaluation.missingModuleCodes,
    };
  });
}

/**
 * Loads student statuses strictly scoped to the given academic period and
 * enriches completed students with KNEC graduation eligibility.
 */
export const getPeriodStudentData = cache(
  async (academicPeriodId: string | null, periodStatus: string | null): Promise<PeriodStudentData> => {
    const supabase = await createClient();

    if (!academicPeriodId) {
      const [rawStudents, summary] = await Promise.all([getStudents(), getStudentSummary()]);
      const students = await attachKnecGraduationEligibility(supabase, rawStudents);
      return {
        students,
        summary: { ...summarizeRows(students), ...summary, dueForGraduation: summarizeRows(students).dueForGraduation, completedCourseOnly: summarizeRows(students).completedCourseOnly },
        isInitialized: true,
        isSnapshotBacked: false,
        migrationPending: false,
      };
    }

    const { data: snapshots, error: snapError } = await supabase
      .from('student_period_statuses')
      .select('student_id, lifecycle_status, academic_phase, current_stage_id')
      .eq('academic_period_id', academicPeriodId);

    if (snapError) {
      if (isMissingTableError(snapError)) {
        const rawStudents = await getStudents();
        const students = await attachKnecGraduationEligibility(supabase, rawStudents);
        return {
          students,
          summary: summarizeRows(students),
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
        const rawStudents = await getStudents();
        const students = await attachKnecGraduationEligibility(supabase, rawStudents);
        return {
          students,
          summary: summarizeRows(students),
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

    const enrichedStudents = await attachKnecGraduationEligibility(supabase, scopedStudents);

    return {
      students: enrichedStudents,
      summary: summarizeRows(enrichedStudents),
      isInitialized: true,
      isSnapshotBacked: true,
      migrationPending: false,
    };
  },
);
