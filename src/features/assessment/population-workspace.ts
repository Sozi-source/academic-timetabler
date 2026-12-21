import { cache } from 'react';

import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { compareAdmissionNumbers } from '@/features/students/admission-number-sort';
import { getUnifiedUnitRoster } from '@/features/academic-roster/unified-roster';
import { loadRegisteredStudentIdsForUnits } from '@/features/assessment/unit-sibling-groups';
import { resolveAssessmentEntryWindow } from '@/features/assessment/marks-entry-window';

type UnknownRow = Record<string, unknown>;

function asString(
  value: unknown,
): string | null {
  return typeof value === 'string'
    ? value
    : null;
}

function asNumber(
  value: unknown,
): number | null {
  return typeof value === 'number'
    ? value
    : null;
}

function relationRow(
  value: unknown,
): UnknownRow | null {
  if (
    value &&
    typeof value === 'object' &&
    !Array.isArray(value)
  ) {
    return value as UnknownRow;
  }

  if (
    Array.isArray(value) &&
    value.length > 0 &&
    value[0] &&
    typeof value[0] === 'object'
  ) {
    return value[0] as UnknownRow;
  }

  return null;
}

export interface AssessmentPopulationStudent {
  populationId: string;
  studentId: string;
  admissionNumber: string;
  fullName: string;
  attendanceStatus:
    | 'expected'
    | 'absent';
  registrationStatus: string | null;
  cohortId?: string;
  cohortName?: string;
}

export interface AssessmentPopulationWorkspace {
  assessmentId: string;
  assessmentType:
    | 'cat'
    | 'exam'
    | null;
  workflowStatus: string | null;
  trainerEntryOpen: boolean;
  trainerCatEntryOpen?: boolean;
  trainerExamEntryOpen?: boolean;
  marksSubmittedAt: string | null;
  populationGeneratedAt: string | null;
  populationLockedAt: string | null;
  unit: {
    id: string;
    code: string | null;
    name: string;
  };
  cohort: {
    id: string;
    name: string;
  } | null;
  academicPeriod: {
    id: string;
    code: string | null;
    name: string;
  };
  registeredPopulation: number;
  expectedToSit: number;
  markedAbsent: number;
  students: AssessmentPopulationStudent[];
}

export const getAllocationPopulationWorkspace = cache(
  async (allocationId: string): Promise<AssessmentPopulationWorkspace> => {
    const supabase = createAdminClient();

    const { data: alloc, error: allocErr } = await supabase
      .from('teaching_allocations')
      .select(`
        id,
        academic_period_id,
        cohort_id,
        unit_id,
        unit:units(id, code, name),
        cohort:cohorts(id, name),
        period:academic_periods(id, code, name)
      `)
      .eq('id', allocationId)
      .maybeSingle();

    if (allocErr || !alloc) {
      throw new Error('Teaching allocation was not found.');
    }

    const unit = Array.isArray(alloc.unit) ? alloc.unit[0] : alloc.unit;
    const cohort = Array.isArray(alloc.cohort) ? alloc.cohort[0] : alloc.cohort;
    const period = Array.isArray(alloc.period) ? alloc.period[0] : alloc.period;

    // Allocation documents and allocation-level marks use the unified unit
    // roster across every cohort taking this unit. Use the admin client after
    // allocation access has been verified so cross-department trainers still
    // see individually assigned transfer students (`student_class_assignments`).
    const admin = createAdminClient();
    const roster = await getUnifiedUnitRoster({
      supabase: admin,
      allocationId: alloc.id,
      unitId: alloc.unit_id,
      academicPeriodId: alloc.academic_period_id,
    });

    const students: AssessmentPopulationStudent[] = roster.students.map((st) => ({
      populationId: st.studentId,
      studentId: st.studentId,
      admissionNumber: st.admissionNumber,
      fullName: st.fullName,
      attendanceStatus: st.attendanceStatus,
      registrationStatus: st.registrationStatus,
      cohortId: st.cohortId,
      cohortName: st.cohortName,
    }));

    // Look up or provision the authoritative assessment event for this allocation
    let resolvedAssessmentId = `alloc-${alloc.id}`;
    let resolvedWorkflowStatus = 'open';
    let trainerEntryOpen = false;
    let trainerCatEntryOpen = false;
    let trainerExamEntryOpen = false;
    let marksSubmittedAt: string | null = null;

    const { data: existingEvent } = await supabase
      .from('assessment_events')
      .select('*')
      .eq('academic_period_id', alloc.academic_period_id)
      .eq('unit_id', alloc.unit_id)
      .eq('assessment_type', 'exam')
      .maybeSingle();

    if (existingEvent?.id) {
      resolvedAssessmentId = existingEvent.id;
      resolvedWorkflowStatus = (existingEvent.operational_workflow_status as string) || 'open';
      const entryWindow = resolveAssessmentEntryWindow(existingEvent);
      trainerEntryOpen = entryWindow.trainerEntryOpen;
      trainerCatEntryOpen = entryWindow.trainerCatEntryOpen;
      trainerExamEntryOpen = entryWindow.trainerExamEntryOpen;
      marksSubmittedAt = asString(existingEvent.marks_submitted_at);
    } else {
      const { data: provisionedId } = await supabase.rpc(
        'ensure_unit_markbook_ready',
        {
          p_academic_period_id: alloc.academic_period_id,
          p_unit_id: alloc.unit_id,
        },
      );
      if (provisionedId) {
        resolvedAssessmentId = provisionedId as string;
        const { data: provisionedEvent } = await supabase
          .from('assessment_events')
          .select('*')
          .eq('id', resolvedAssessmentId)
          .maybeSingle();
        const entryWindow = resolveAssessmentEntryWindow(provisionedEvent);
        trainerEntryOpen = entryWindow.trainerEntryOpen;
        trainerCatEntryOpen = entryWindow.trainerCatEntryOpen;
        trainerExamEntryOpen = entryWindow.trainerExamEntryOpen;
        marksSubmittedAt = asString(provisionedEvent?.marks_submitted_at);
      }
    }

    return {
      assessmentId: resolvedAssessmentId,
      assessmentType: 'exam',
      workflowStatus: resolvedWorkflowStatus,
      trainerEntryOpen,
      trainerCatEntryOpen,
      trainerExamEntryOpen,
      marksSubmittedAt,
      populationGeneratedAt: null,
      populationLockedAt: null,
      unit: {
        id: alloc.unit_id,
        code: unit?.code ?? null,
        name: unit?.name ?? 'Unit',
      },
      academicPeriod: {
        id: alloc.academic_period_id,
        code: period?.code ?? 'SEM',
        name: period?.name ?? 'Academic Period',
      },
      cohort: {
        id: alloc.cohort_id || (roster.cohortIds[0] ?? ''),
        name: roster.joinedCohortName || cohort?.name || 'Cohort',
      },
      students,
      registeredPopulation: students.length,
      expectedToSit: students.length,
      markedAbsent: 0,
    };
  }
);

export const getAssessmentPopulationWorkspace =
  cache(async (
    assessmentId: string,
    allocationId?: string,
  ): Promise<AssessmentPopulationWorkspace> => {
    if (assessmentId.startsWith('alloc-')) {
      const allocId = assessmentId.replace('alloc-', '');
      return getAllocationPopulationWorkspace(allocId);
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(assessmentId);
    if (!isUUID) {
      throw new Error(`Invalid assessment identifier: "${assessmentId}"`);
    }

    const supabase = createAdminClient();

    const {
      data: eventData,
      error: eventError,
    } = await supabase
      .from('assessment_event_workspace')
      .select('*')
      .eq('id', assessmentId)
      .maybeSingle();

    if (eventError) {
      throw new Error(
        `Unable to load assessment: ${eventError.message}`,
      );
    }

    if (!eventData) {
      throw new Error(
        'Assessment was not found.',
      );
    }

    const event =
      eventData as UnknownRow;

    const { data: eventControl, error: controlError } = await supabase
      .from('assessment_events')
      .select('*')
      .eq('id', assessmentId)
      .maybeSingle();
    if (controlError) throw new Error(`Unable to load trainer entry status: ${controlError.message}`);

    const periodId =
      asString(event.academic_period_id);

    const unitId =
      asString(event.unit_id);

    const cohortId =
      asString(event.cohort_id);

    if (!periodId || !unitId) {
      throw new Error(
        'Assessment is missing its Academic Period or unit.',
      );
    }

    const [
      periodResult,
      unitResult,
      cohortResult,
      populationResult,
    ] = await Promise.all([
      supabase
        .from('academic_periods')
        .select('id, code, name')
        .eq('id', periodId)
        .maybeSingle(),

      supabase
        .from('units')
        .select('id, code, name')
        .eq('id', unitId)
        .maybeSingle(),

      cohortId
        ? supabase
            .from('cohorts')
            .select('id, name')
            .eq('id', cohortId)
            .maybeSingle()
        : Promise.resolve({
            data: null,
            error: null,
          }),

      supabase
        .from(
          'assessment_population_workspace_rows',
        )
        .select('*')
        .eq('assessment_id', assessmentId),
    ]);

    const error =
      periodResult.error ??
      unitResult.error ??
      cohortResult.error ??
      populationResult.error;

    if (error) {
      throw new Error(
        `Unable to load assessment population: ${error.message}`,
      );
    }

    if (
      !periodResult.data ||
      !unitResult.data
    ) {
      throw new Error(
        'Assessment reference data is incomplete.',
      );
    }

    const populationRows =
      (populationResult.data ??
        []) as UnknownRow[];

    const populationByStudentId = new Map(
      populationRows.map((row) => [
        asString(row.student_id) ?? '',
        row,
      ]),
    );

    // Discover authoritative roster across all cohorts taking this unit.
    // Use the admin client after assessment access has been verified so
    // cross-department trainers still see individually assigned transfer
    // students (`student_class_assignments`).
    const rosterAdmin = createAdminClient();
    const roster = await getUnifiedUnitRoster({
      supabase: rosterAdmin,
      unitId,
      academicPeriodId: periodId,
      allocationId,
    });

    const discoveredCohortName =
      roster.joinedCohortName ||
      (cohortResult.data ? cohortResult.data.name : null);

    const candidateStudentIds = new Set(
      roster.students.map((st) => st.studentId),
    );

    // Identify any students in workspace rows that were not in unified roster
    const extraStudentIds = populationRows
      .map((row) => asString(row.student_id))
      .filter((id): id is string => Boolean(id) && !candidateStudentIds.has(id));

    const isLockedOrFinalized =
      ['submitted', 'finalised', 'archived'].includes(asString(event.workflow_status) ?? '')
      || Boolean(eventControl?.exam_marks_finalized_at)
      || eventControl?.status === 'closed';

    let extraStudentRows: UnknownRow[] = [];
    if (extraStudentIds.length > 0) {
      const [registeredExtraIds, committedExtraIds] = await Promise.all([
        loadRegisteredStudentIdsForUnits(rosterAdmin, periodId, [unitId], extraStudentIds),
        isLockedOrFinalized
          ? rosterAdmin
              .from('assessment_results')
              .select('student_id')
              .eq('assessment_event_id', assessmentId)
              .in('student_id', extraStudentIds)
              .then(({ data }) => new Set((data ?? []).map((r) => String(r.student_id))))
          : Promise.resolve(new Set<string>()),
      ]);

      const reportingExtraIds = await rosterAdmin
        .from('student_period_reporting')
        .select('student_id, reporting_status')
        .eq('academic_period_id', periodId)
        .in('student_id', extraStudentIds)
        .in('reporting_status', ['deferred', 'dropped_out'])
        .then(({ data }) => new Set((data ?? []).map((r) => String(r.student_id))));

      const allowedExtraIds = extraStudentIds.filter(
        (id) =>
          !reportingExtraIds.has(id)
          && (registeredExtraIds.has(id) || committedExtraIds.has(id)),
      );

      if (allowedExtraIds.length > 0) {
        const { data: extraStudents } = await rosterAdmin
          .from('students')
          .select('id, admission_number, full_name, current_cohort_id, lifecycle_status, academic_phase, cohort:cohorts(id, name)')
          .in('id', allowedExtraIds);
        extraStudentRows = ((extraStudents ?? []) as UnknownRow[]).filter((st) => {
          const lifecycle = (asString(st.lifecycle_status) ?? '').toLowerCase();
          if (lifecycle && !['admitted', 'active'].includes(lifecycle)) return false;
          const phase = (asString(st.academic_phase) ?? '').toLowerCase();
          if (phase && phase !== 'in_class') return false;
          return true;
        });
      }
    }

    const extraStudentById = new Map(
      extraStudentRows.map((st) => [asString(st.id) ?? '', st]),
    );

    const mergedStudents: AssessmentPopulationStudent[] = [];

    // 1. Add all students discovered across all taking cohorts
    for (const st of roster.students) {
      const popRow = populationByStudentId.get(st.studentId);
      const attendance =
        popRow && asString(popRow.attendance_status) === 'absent'
          ? 'absent'
          : st.attendanceStatus === 'absent'
            ? 'absent'
            : 'expected';

      mergedStudents.push({
        populationId: (popRow ? asString(popRow.id) : null) ?? st.studentId,
        studentId: st.studentId,
        admissionNumber: st.admissionNumber,
        fullName: st.fullName,
        attendanceStatus: attendance,
        registrationStatus:
          (popRow ? asString(popRow.snapshot_registration_status) : null) ??
          st.registrationStatus,
        cohortId: st.cohortId,
        cohortName: st.cohortName,
      });
    }

    // 2. Add any extra students from population rows
    for (const extraId of extraStudentIds) {
      const extra = extraStudentById.get(extraId);
      if (!extra) continue;
      const popRow = populationByStudentId.get(extraId);
      const cohortObj = relationRow(extra.cohort);

      mergedStudents.push({
        populationId: (popRow ? asString(popRow.id) : null) ?? extraId,
        studentId: extraId,
        admissionNumber: asString(extra.admission_number) ?? '—',
        fullName: asString(extra.full_name) ?? 'Student',
        attendanceStatus:
          popRow && asString(popRow.attendance_status) === 'absent'
            ? 'absent'
            : 'expected',
        registrationStatus: popRow
          ? asString(popRow.snapshot_registration_status)
          : 'registered',
        cohortId: asString(extra.current_cohort_id) ?? undefined,
        cohortName: cohortObj ? asString(cohortObj.name) ?? undefined : undefined,
      });
    }

    // Sort by cohort name, then naturally by admission number
    const students = mergedStudents.sort((first, second) => {
      const cohortComparison = (first.cohortName || '').localeCompare(second.cohortName || '');
      if (cohortComparison !== 0) return cohortComparison;
      return compareAdmissionNumbers(first.admissionNumber, second.admissionNumber);
    });

    const markedAbsent =
      students.filter(
        (student) =>
          student.attendanceStatus ===
          'absent',
      ).length;

    const registeredPopulation =
      students.length;

    const entryWindow = resolveAssessmentEntryWindow(eventControl);

    return {
      assessmentId,
      assessmentType:
        asString(
          event.assessment_type,
        ) === 'cat'
          ? 'cat'
          : asString(
                event.assessment_type,
              ) === 'exam'
            ? 'exam'
            : null,
      workflowStatus:
        asString(
          event.workflow_status,
        ),
      trainerEntryOpen: entryWindow.trainerEntryOpen,
      trainerCatEntryOpen: entryWindow.trainerCatEntryOpen,
      trainerExamEntryOpen: entryWindow.trainerExamEntryOpen,
      marksSubmittedAt: asString(eventControl?.marks_submitted_at),
      populationGeneratedAt:
        asString(
          event.population_generated_at,
        ),
      populationLockedAt:
        asString(
          event.population_locked_at,
        ),
      unit: {
        id: unitResult.data.id,
        code:
          unitResult.data.code ??
          null,
        name:
          unitResult.data.name,
      },
      cohort:
        cohortResult.data
          ? {
              id:
                cohortResult.data.id,
              name:
                discoveredCohortName || cohortResult.data.name,
            }
          : discoveredCohortName
            ? {
                id: '',
                name: discoveredCohortName,
              }
            : null,
      academicPeriod: {
        id: periodResult.data.id,
        code:
          periodResult.data.code ??
          null,
        name:
          periodResult.data.name,
      },
      registeredPopulation,
      expectedToSit:
        registeredPopulation -
        markedAbsent,
      markedAbsent,
      students,
    };
  });
