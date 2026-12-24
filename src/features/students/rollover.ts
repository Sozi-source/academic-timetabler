import 'server-only';

import { cache } from 'react';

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
  startsOn: string | null;
  endsOn: string | null;
}

export interface SemesterRolloverData extends RolloverClassification {
  departmentName: string;
  activePeriod: ActivePeriodSummary | null;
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

export const getSemesterRolloverData = cache(async (): Promise<SemesterRolloverData> => {
  const profile = await requireHodAccess();
  const todayIso = new Date().toISOString().slice(0, 10);

  if (!profile.activeDepartmentId) {
    return {
      departmentName: profile.departmentName,
      activePeriod: null,
      finalAttachmentCandidates: [],
      returningAttachmentCandidates: [],
      expiredCohortInClassCandidates: [],
      deferredReviewCandidates: [],
      totalPendingAttention: 0,
      staleCohortActiveCount: 0,
    };
  }

  const supabase = await createClient();
  const departmentId = profile.activeDepartmentId;

  const [activePeriodRes, programmesRes, stagesRes, studentsRes] = await Promise.all([
    supabase
      .from('academic_periods')
      .select('id, code, name, starts_on, ends_on')
      .eq('status', 'active')
      .order('starts_on', { ascending: false })
      .limit(1)
      .maybeSingle(),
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
      .eq('department_id', departmentId)
      .in('lifecycle_status', ['admitted', 'active', 'deferred']),
  ]);

  if (activePeriodRes.error) {
    throw new Error(`Unable to load active academic period: ${activePeriodRes.error.message}`);
  }
  if (programmesRes.error) {
    throw new Error(`Unable to load programmes: ${programmesRes.error.message}`);
  }
  if (stagesRes.error) {
    throw new Error(`Unable to load programme stages: ${stagesRes.error.message}`);
  }
  if (studentsRes.error) {
    throw new Error(`Unable to load students for rollover review: ${studentsRes.error.message}`);
  }

  const activePeriod: ActivePeriodSummary | null = activePeriodRes.data
    ? {
        id: activePeriodRes.data.id,
        code: activePeriodRes.data.code,
        name: activePeriodRes.data.name,
        startsOn: activePeriodRes.data.starts_on ?? null,
        endsOn: activePeriodRes.data.ends_on ?? null,
      }
    : null;

  const programmeById = new Map(
    (programmesRes.data ?? []).map((p) => [p.id, p]),
  );

  const stages: RolloverStageRef[] = (stagesRes.data ?? []).map((s) => ({
    id: s.id,
    programmeId: s.programme_id,
    code: s.code,
    name: s.name,
    sequenceNumber: s.sequence_number,
  }));

  const rawStudents = studentsRes.data ?? [];
  const activeAttachmentIds = rawStudents
    .filter(
      (s) =>
        (s.lifecycle_status === 'active' || s.lifecycle_status === 'admitted') &&
        s.academic_phase === 'attachment',
    )
    .map((s) => s.id);
  const deferredIds = rawStudents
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

  const inputs: RolloverStudentInput[] = rawStudents.map((s) => {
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
    ...classified,
  };
});

/**
 * Lightweight count query used for the rollover review banner on /students and /students/status.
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

  const supabase = await createClient();
  const departmentId = profile.activeDepartmentId;

  const [activePeriodRes, stagesRes, studentsRes] = await Promise.all([
    supabase
      .from('academic_periods')
      .select('code, name, starts_on')
      .eq('status', 'active')
      .order('starts_on', { ascending: false })
      .limit(1)
      .maybeSingle(),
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
      .eq('department_id', departmentId)
      .in('lifecycle_status', ['admitted', 'active']),
  ]);

  const activePeriod = activePeriodRes.data ?? null;
  const cutoff = activePeriod?.starts_on ?? todayIso;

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
    const cohort = firstOf(s.current_cohort);
    const cohortExpired = isCohortCompletedOrExpired(
      cohort?.status,
      cohort?.expected_completion_date,
      cutoff,
    );
    if (cohortExpired) staleCohortActiveCount += 1;

    if (s.academic_phase === 'attachment') {
      attachmentCount += 1;
      const stageId = s.current_stage_id ?? cohort?.current_stage_id ?? null;
      const stage = stageId ? stageById.get(stageId) : null;
      const maxSeq = maxSeqByProgramme.get(s.programme_id);
      const isTerminal = Boolean(stage && maxSeq !== undefined && stage.sequence_number >= maxSeq);
      if (isTerminal || cohortExpired) {
        finalAttachmentCount += 1;
      }
    }
  }

  return {
    activePeriodName: activePeriod?.name ?? null,
    activePeriodCode: activePeriod?.code ?? null,
    finalAttachmentCount,
    staleCohortActiveCount,
    totalPendingAttention: Math.max(staleCohortActiveCount, attachmentCount),
  };
});
