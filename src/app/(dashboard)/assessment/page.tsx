import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { getAssessmentControlCenterData } from '@/features/assessment/control-center-queries';
import { AssessmentControlCenter } from '@/features/assessment/assessment-control-center';
import { PendingMarkSubmissionsPanel } from '@/features/assessment/marks/pending-mark-submissions-panel';
import { getPendingMarkSubmissions } from '@/features/assessment/marks/pending-submissions';

interface PageProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}

export default async function AssessmentModulePage({ searchParams }: PageProps) {
  await requireHodAccess();
  const [params, workingContext] = await Promise.all([
    searchParams,
    getWorkingAcademicPeriodContext(),
  ]);
  const workingPeriod = workingContext.workingPeriod;
  const requestedPeriodId = typeof params.periodId === 'string' ? params.periodId : undefined;
  const requestedMismatchPeriod =
    requestedPeriodId && workingPeriod && requestedPeriodId !== workingPeriod.id
      ? (workingContext.periods.find((period) => period.id === requestedPeriodId) ?? null)
      : null;
  const effectivePeriodId = workingPeriod?.id ?? requestedPeriodId;

  const [data, pendingSubmissions] = await Promise.all([
    getAssessmentControlCenterData(effectivePeriodId),
    getPendingMarkSubmissions(workingPeriod?.id),
  ]);

  return (
    <div className="space-y-5">
      {requestedMismatchPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}
      <PendingMarkSubmissionsPanel items={pendingSubmissions} />
      <AssessmentControlCenter data={data} />
    </div>
  );
}
