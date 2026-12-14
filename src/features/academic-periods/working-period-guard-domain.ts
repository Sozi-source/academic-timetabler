import { isTimetableMutationAllowedStatus } from './selection';
import type { WorkingAcademicPeriodSummary } from './working-period-types';

export interface WorkingPeriodMutationEvaluation {
  ok: true;
  message?: never;
}

export interface WorkingPeriodMutationRejection {
  ok: false;
  reason: 'invalid_id' | 'not_found' | 'read_only' | 'mismatch';
  message: string;
}

export type WorkingPeriodMutationGuardResult =
  | WorkingPeriodMutationEvaluation
  | WorkingPeriodMutationRejection;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isUuidString(value: string | null | undefined): value is string {
  return Boolean(value && UUID_PATTERN.test(value.trim()));
}

export function evaluateWorkingPeriodMutationGuard({
  targetPeriod,
  workingPeriod,
  expectedWorkingPeriodId,
  actionLabel = 'perform this timetable action',
}: {
  targetPeriod: Pick<WorkingAcademicPeriodSummary, 'id' | 'code' | 'name' | 'status'> | null;
  workingPeriod: Pick<WorkingAcademicPeriodSummary, 'id' | 'code' | 'name' | 'status'> | null;
  expectedWorkingPeriodId?: string | null;
  actionLabel?: string;
}): WorkingPeriodMutationGuardResult {
  if (!targetPeriod) {
    return {
      ok: false,
      reason: 'not_found',
      message: 'The target Academic Period could not be found.',
    };
  }

  if (!isTimetableMutationAllowedStatus(targetPeriod.status)) {
    return {
      ok: false,
      reason: 'read_only',
      message: `${targetPeriod.code} (${targetPeriod.name}) is ${targetPeriod.status}. Closed and archived semesters are read-only and cannot ${actionLabel}.`,
    };
  }

  const trimmedExpected = expectedWorkingPeriodId?.trim();
  if (
    workingPeriod &&
    ((trimmedExpected && trimmedExpected !== workingPeriod.id) ||
      workingPeriod.id !== targetPeriod.id)
  ) {
    return {
      ok: false,
      reason: 'mismatch',
      message: `Working semester mismatch: your active working semester is currently ${workingPeriod.code} — ${workingPeriod.name}. Refresh this page before continuing.`,
    };
  }

  return { ok: true };
}
