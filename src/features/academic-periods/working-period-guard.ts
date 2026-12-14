import 'server-only';

import { getAcademicPeriodById } from './queries';
import {
  evaluateWorkingPeriodMutationGuard,
  isUuidString,
  type WorkingPeriodMutationGuardResult,
} from './working-period-guard-domain';
import { getWorkingAcademicPeriodContext } from './working-period-queries';

export async function verifyWorkingPeriodMutationGuard({
  academicPeriodId,
  expectedWorkingPeriodId,
  actionLabel = 'perform this timetable action',
}: {
  academicPeriodId: string;
  expectedWorkingPeriodId?: string | null;
  actionLabel?: string;
}): Promise<WorkingPeriodMutationGuardResult> {
  if (!isUuidString(academicPeriodId)) {
    return {
      ok: false,
      reason: 'invalid_id',
      message: 'Select a valid Academic Period before continuing.',
    };
  }

  const [targetPeriod, workingContext] = await Promise.all([
    getAcademicPeriodById(academicPeriodId),
    getWorkingAcademicPeriodContext(),
  ]);

  return evaluateWorkingPeriodMutationGuard({
    targetPeriod: targetPeriod
      ? {
          id: targetPeriod.id,
          code: targetPeriod.code,
          name: targetPeriod.name,
          status: targetPeriod.status,
        }
      : null,
    workingPeriod: workingContext.workingPeriod,
    expectedWorkingPeriodId,
    actionLabel,
  });
}
