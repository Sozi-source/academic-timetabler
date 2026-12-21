import type { Metadata } from 'next';
import { UserX } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { getMissingMarksAndAbsencesData } from '@/features/assessment/missing-marks';
import { MissingMarksWorkspace } from '@/features/assessment/missing-marks-workspace';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Missing Marks & Absences | Exam Control',
  description: 'Review students with missing CAT/Exam marks or marked absent across department units.',
};

export default async function MissingMarksPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const [{ period }, workingContext] = await Promise.all([
    searchParams,
    getWorkingAcademicPeriodContext(),
  ]);
  const workingPeriod = workingContext.workingPeriod;
  const requestedMismatchPeriod =
    period && workingPeriod && period !== workingPeriod.id
      ? (workingContext.periods.find((item) => item.id === period) ?? null)
      : null;
  const data = await getMissingMarksAndAbsencesData(workingPeriod?.id ?? period);

  return (
    <div className="admin-screen space-y-3">
      <div className="print:hidden">
        <PageHeader
          title="Missing Marks & Absences"
          icon={UserX}
          context={
            workingPeriod ? (
              <Badge variant={workingPeriod.status === 'active' ? 'info' : 'warning'}>
                {workingPeriod.code} · {workingPeriod.name}
              </Badge>
            ) : null
          }
        />
      </div>

      {requestedMismatchPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}

      <MissingMarksWorkspace
        departmentName={data.departmentName}
        periods={data.periods}
        selectedPeriodId={data.selectedPeriodId}
        selectedPeriodName={data.selectedPeriodName}
        records={data.records}
      />
    </div>
  );
}
