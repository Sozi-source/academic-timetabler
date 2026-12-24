import 'server-only';

import { cache } from 'react';

import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { createClient } from '@/lib/supabase/server';

import {
  classifyRolloverCandidates,
  isCohortCompletedOrExpired,
  type RolloverClassification,
  type RolloverStageRef,
  type RolloverStudentInput,
} from './rollover-classification';

export interface ActivePeriodSummary {
  id: string;
  code: string;
  name: string;
  status: string;
  startsOn: string | null;
  endsOn: string | null;
}

export interface SemesterRolloverData extends RolloverClassification {
  departmentName: string;
  activePeriod: ActivePeriodSummary | null;
  isPeriodSnapshotBacked: boolean;
}

export interface RolloverAlertSummary {
  activePeriodName: string | null;
  activePeriodCode: string | null;
  finalAttachmentCount: number;
  staleCohortActiveCount: number;
  totalPendingAttention: number;
}

function firstOf<T>(value: T | T[] | null | undefined): T | null {
  if (Array.isArray(value)) return value[0] ?? null;
  return value ?? null;
}

function isMissingSnapshotTable(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  const msg = (error.message ?? '').toLowerCase();
  return (
    error.code === '42P01' ||
    error.code === 'PGRST205' ||
    msg.includes('student_period_statuses')
  );
}

export const getSemesterRolloverData = cache(async (): Promise<SemesterRolloverData> => {
  const profile = await requireHodAccess();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!profile.activeDepartmentId) {
    return {
      departmentName: profile.departmentName,
      activePeriod: null,
      isPeriodSnapshotBacked: false,
      finalAttachmentCandidates: [],
      returningAttachmentCandidates: [],
      expiredCohortInClassCandidates: [],
      deferredReviewCandidates: [],
      totalPendingAttention: 0,
      staleCohortActiveCount: 0,
    };
  }

  const [workingContext, supabase] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    createClient(),
  ]);
  const departmentId = profile.activeDepartmentId;
  const wp = workingContext.workingPeriod;

  const activePeriod: ActivePeriodSummary | null = wp
    ? {
        id: wp.id,
        code: wp.code,
        name: wp.name,
        status: wp.status,
        startsOn: wp.startsOn ?? null,
        endsOn: wp.endsOn ?? null,
      }
    : null;

  const [programmesRes, stagesRes, studentsRes, snapshotsRes] = await Promise.all([
    supabase
      .from('programmes')
      .select('id, code, name')
      .eq('department_id', departmentId),
    supabase
      .from('programme_stages')
      .select('id, programme_id, code, name, sequence_number')
      .eq('department_id', departmentId)
      .eq('is_active', true)
      .order('sequence_number', { ascending: true }),
    supabase
      .from('students')
      .select(`
        id,
        admission_number,
        full_name,
        programme_id,
        current_cohort_id,
        current_stage_id,
        lifecycle_status,
        academic_phase,
        current_cohort:cohorts!students_current_cohort_id_fkey(id, code, name, status, expected_completion_date, current_stage_id)
      `)
      .eq('department_id', departmentId),
    activePeriod
      ? supabase
          .from('student_period_statuses')
          .select('student_id, lifecycle_status, academic_phase, current_stage_id')
          .eq('academic_period_id', activePeriod.id)
          .eq('department_id', departmentId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (programmesRes.error) {
    throw new Error(`Unable to load programmes: ${programmesRes.error.message}`);
  }
  if (stagesRes.error) {
    throw new Error(`Unable to load programme stages: ${stagesRes.error.message}`);
  }
  if (studentsRes.error) {
    throw new Error(`Unable to load students for rollover review: ${studentsRes.error.message}`);
  }

  const snapshotMissing = snapshotsRes.error ? isMissingSnapshotTable(snapshotsRes.error) : false;
  if (snapshotsRes.error && !snapshotMissing) {
    throw new Error(`Unable to load period status snapshots: ${snapshotsRes.error.message}`);
  }

  const snapshotRows = snapshotMissing ? [] : snapshotsRes.data ?? [];
  const snapshotByStudent = new Map(snapshotRows.map((row) => [row.student_id, row]));
  const useSnapshots = snapshotRows.length > 0;

  const programmeById = new Map((programmesRes.data ?? []).map((p) => [p.id, p]));
  const stages: RolloverStageRef[] = (stagesRes.data ?? []).map((s) => ({
    id: s.id,
    programmeId: s.programme_id,
    code: s.code,
    name: s.name,
    sequenceNumber: s.sequence_number,
  }));

  const mergedStudents = (studentsRes.data ?? [])
    .filter((s) => (useSnapshots ? snapshotByStudent.has(s.id) : true))
    .map((s) => {
      const snap = snapshotByStudent.get(s.id);
      return {
        ...s,
        lifecycle_status: snap?.lifecycle_status ?? s.lifecycle_status,
        academic_phase: snap?.academic_phase ?? s.academic_phase,
        current_stage_id: snap ? snap.current_stage_id : s.current_stage_id,
      };
    })
    .filter((s) =>
      s.lifecycle_status === 'admitted' ||
      s.lifecycle_status === 'active' ||
      s.lifecycle_status === 'deferred',
    );

  const activeAttachmentIds = mergedStudents
    .filter(
      (s) =>
        (s.lifecycle_status === 'active' || s.lifecycle_status === 'admitted') &&
        s.academic_phase === 'attachment',
    )
    .map((s) => s.id);
  const deferredIds = mergedStudents
    .filter((s) => s.lifecycle_status === 'deferred')
    .map((s) => s.id);

  const referredCountByStudent = new Map<string, number>();
  const expectedResumeByStudent = new Map<string, string>();

  const [resultsRes, deferralsRes] = await Promise.all([
    activeAttachmentIds.length > 0
      ? supabase
          .from('assessment_results')
          .select('student_id, grade')
          .in('student_id', activeAttachmentIds)
      : Promise.resolve({ data: [], error: null }),
    deferredIds.length > 0
      ? supabase
          .from('student_lifecycle_events')
          .select('student_id, expected_resume_date, effective_date, created_at')
          .in('student_id', deferredIds)
          .eq('event_type', 'deferral')
          .not('expected_resume_date', 'is', null)
          .order('effective_date', { ascending: false })
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (!resultsRes.error) {
    for (const row of resultsRes.data ?? []) {
      const grade = (row.grade ?? '').toUpperCase();
      if (row.student_id && (grade.includes('REFER') || grade.includes('FAIL'))) {
        referredCountByStudent.set(
          row.student_id,
          (referredCountByStudent.get(row.student_id) ?? 0) + 1,
        );
      }
    }
  }

  if (!deferralsRes.error) {
    for (const row of deferralsRes.data ?? []) {
      if (row.student_id && row.expected_resume_date && !expectedResumeByStudent.has(row.student_id)) {
        expectedResumeByStudent.set(row.student_id, row.expected_resume_date);
      }
    }
  }

  const inputs: RolloverStudentInput[] = mergedStudents.map((s) => {
    const programme = s.programme_id ? programmeById.get(s.programme_id) : null;
    const cohort = firstOf(s.current_cohort);
    return {
      id: s.id,
      admissionNumber: s.admission_number ?? '—',
      fullName: s.full_name ?? 'Unknown Student',
      programmeId: s.programme_id ?? '',
      programmeCode: programme?.code ?? '—',
      programmeName: programme?.name ?? 'Unassigned',
      cohortId: cohort?.id ?? s.current_cohort_id ?? null,
      cohortCode: cohort?.code ?? '—',
      cohortName: cohort?.name ?? cohort?.code ?? 'Unassigned',
      cohortStatus: cohort?.status ?? null,
      cohortExpectedCompletionDate: cohort?.expected_completion_date ?? null,
      currentStageId: s.current_stage_id ?? cohort?.current_stage_id ?? null,
      lifecycleStatus: s.lifecycle_status,
      academicPhase: s.academic_phase ?? null,
      referredUnitCount: referredCountByStudent.get(s.id) ?? 0,
      expectedResumeDate: expectedResumeByStudent.get(s.id) ?? null,
    };
  });

  const classified = classifyRolloverCandidates(inputs, stages, {
    activePeriodStartsOn: activePeriod?.startsOn ?? null,
    activePeriodEndsOn: activePeriod?.endsOn ?? null,
    todayIso,
  });

  return {
    departmentName: profile.departmentName,
    activePeriod,
    isPeriodSnapshotBacked: !snapshotMissing,
    ...classified,
  };
});

/**
 * Lightweight count query used for the rollover review banner on /students and /students/status.
 * Evaluates against the globally selected working period when available.
 */
export const getRolloverAlertSummary = cache(async (): Promise<RolloverAlertSummary> => {
  const profile = await requireHodAccess();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!profile.activeDepartmentId) {
    return {
      activePeriodName: null,
      activePeriodCode: null,
      finalAttachmentCount: 0,
      staleCohortActiveCount: 0,
      totalPendingAttention: 0,
    };
  }

  const [workingContext, supabase] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    createClient(),
  ]);
  const departmentId = profile.activeDepartmentId;
  const wp = workingContext.workingPeriod;
  const cutoff = wp?.startsOn ?? todayIso;

  const [stagesRes, studentsRes, snapshotsRes] = await Promise.all([
    supabase
      .from('programme_stages')
      .select('id, programme_id, sequence_number')
      .eq('department_id', departmentId)
      .eq('is_active', true),
    supabase
      .from('students')
      .select(`
        id,
        programme_id,
        current_stage_id,
        lifecycle_status,
        academic_phase,
        current_cohort:cohorts!students_current_cohort_id_fkey(status, expected_completion_date, current_stage_id)
      `)
      .eq('department_id', departmentId),
    wp
      ? supabase
          .from('student_period_statuses')
          .select('student_id, lifecycle_status, academic_phase, current_stage_id')
          .eq('academic_period_id', wp.id)
          .eq('department_id', departmentId)
      : Promise.resolve({ data: [], error: null }),
  ]);

  const snapshotRows =
    snapshotsRes.error && isMissingSnapshotTable(snapshotsRes.error)
      ? []
      : snapshotsRes.data ?? [];
  const snapByStudent = new Map(snapshotRows.map((row) => [row.student_id, row]));
  const useSnapshots = snapshotRows.length > 0;

  const stageById = new Map<string, { programme_id: string; sequence_number: number }>();
  const maxSeqByProgramme = new Map<string, number>();
  for (const st of stagesRes.data ?? []) {
    stageById.set(st.id, st);
    const prev = maxSeqByProgramme.get(st.programme_id) ?? 0;
    if (st.sequence_number > prev) maxSeqByProgramme.set(st.programme_id, st.sequence_number);
  }

  let finalAttachmentCount = 0;
  let staleCohortActiveCount = 0;
  let attachmentCount = 0;

  for (const s of studentsRes.data ?? []) {
    const snap = snapByStudent.get(s.id);
    if (useSnapshots && !snap) continue;

    const lifecycle = snap?.lifecycle_status ?? s.lifecycle_status;
    if (lifecycle !== 'admitted' && lifecycle !== 'active') continue;

    const phase = snap?.academic_phase ?? s.academic_phase;
    const cohort = firstOf(s.current_cohort);
    const cohortExpired = isCohortCompletedOrExpired(
      cohort?.status,
      cohort?.expected_completion_date,
      cutoff,
    );
    if (cohortExpired) staleCohortActiveCount += 1;

    if (phase === 'attachment') {
      attachmentCount += 1;
      const stageId = (snap ? snap.current_stage_id : s.current_stage_id) ?? cohort?.current_stage_id ?? null;
      const stage = stageId ? stageById.get(stageId) : null;
      const maxSeq = maxSeqByProgramme.get(s.programme_id);
      const isTerminal = Boolean(stage && maxSeq !== undefined && stage.sequence_number >= maxSeq);
      if (isTerminal || cohortExpired) {
        finalAttachmentCount += 1;
      }
    }
  }

  return {
    activePeriodName: wp?.name ?? null,
    activePeriodCode: wp?.code ?? null,
    finalAttachmentCount,
    staleCohortActiveCount,
    totalPendingAttention: Math.max(staleCohortActiveCount, attachmentCount),
  };
});
