import type { StudentRow } from './types';

type StageAwareStudent = StudentRow & {
  current_stage_sequence_number?: number | null;
};

type CohortWithPeriod = {
  current_academic_period_number?: number | null;
  status?: string | null;
};

function relation<T>(
  value: T | T[] | null | undefined,
): T | null {
  if (!value) {
    return null;
  }

  return Array.isArray(value)
    ? value[0] ?? null
    : value;
}

export function formatStudentStage(
  stageNumber: number | null | undefined,
): string {
  if (
    stageNumber === null ||
    stageNumber === undefined ||
    !Number.isFinite(stageNumber)
  ) {
    return '—';
  }

  const stage = Math.trunc(stageNumber);

  if (stage < 1) {
    return '—';
  }

  const year = Math.floor((stage - 1) / 3) + 1;
  const semester = ((stage - 1) % 3) + 1;

  return `Y${year}S${semester}`;
}

export function getStudentStatusLabel(
  lifecycleStatus: string | null | undefined,
  academicPhase: string | null | undefined,
): string {
  const lifecycle =
    lifecycleStatus?.trim().toLowerCase() ?? '';

  const phase =
    academicPhase?.trim().toLowerCase() ?? '';

  if (lifecycle === 'graduated') {
    return 'Graduated';
  }

  if (lifecycle === 'completed') {
    return 'Awaiting graduation';
  }

  if (lifecycle === 'deferred') {
    return 'Deferred';
  }

  if (lifecycle === 'suspended') {
    return 'Suspended';
  }

  if (lifecycle === 'dropped_out') {
    return 'Dropped out';
  }


  if (
    lifecycle === 'active' ||
    lifecycle === 'admitted'
  ) {
    if (phase === 'attachment') {
      return 'On attachment';
    }

    if (phase === 'clinical_rotation') {
      return 'Clinical rotation';
    }

    return 'In class';
  }

  if (phase === 'awaiting_graduation') {
    return 'Awaiting graduation';
  }

  if (phase === 'attachment') {
    return 'On attachment';
  }

  if (phase === 'clinical_rotation') {
    return 'Clinical rotation';
  }

  if (phase === 'in_class') {
    return 'In class';
  }

  const value = lifecycle || phase;

  if (!value) {
    return 'Status unavailable';
  }

  return value
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) =>
      letter.toUpperCase(),
    );
}

export function getStatusBadgeVariant(
  lifecycleStatus: string | null | undefined,
  academicPhase: string | null | undefined,
): 'success' | 'info' | 'warning' | 'danger' | 'neutral' | 'primary' {
  const label = getStudentStatusLabel(lifecycleStatus, academicPhase);
  if (label === 'In class') return 'success';
  if (label === 'On attachment' || label === 'Clinical rotation') return 'info';
  if (label === 'Deferred' || label === 'Suspended') return 'warning';
  if (label === 'Dropped out') return 'danger';
  if (label === 'Graduated') return 'neutral';
  if (label === 'Awaiting graduation') return 'primary';
  return 'neutral';
}

export function getStudentStageLabel(
  student: StudentRow,
): string {
  const stageAware = student as StageAwareStudent;

  const cohort = relation(
    student.current_cohort as unknown as
      | CohortWithPeriod
      | CohortWithPeriod[]
      | null,
  );

  if (
    stageAware.current_stage_sequence_number !== null &&
    stageAware.current_stage_sequence_number !== undefined
  ) {
    return formatStudentStage(stageAware.current_stage_sequence_number);
  }

  // Completed/archived cohorts without a stage record often retain the default
  // placeholder current_academic_period_number = 1; avoid showing a misleading Y1S1.
  if (cohort?.status === 'completed' || cohort?.status === 'archived') {
    return '—';
  }

  return formatStudentStage(
    cohort?.current_academic_period_number ?? null,
  );
}

export function StudentStatusStage({
  student,
}: {
  student: StudentRow;
}) {
  return (
    <span className="block min-w-24">
      <span className="block font-medium text-text-primary">
        {getStudentStatusLabel(
          student.lifecycle_status,
          student.academic_phase,
        )}
      </span>
      <span className="mt-0.5 block text-[10px] font-semibold tracking-wide text-text-muted sm:text-[11px]">
        {getStudentStageLabel(student)}
      </span>
    </span>
  );
}
