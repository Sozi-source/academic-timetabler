import type { Metadata } from 'next';
import { ShieldCheck } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { ConstraintWorkspace } from '@/features/scheduling-constraints/constraint-workspace';
import { getSchedulingConstraintData } from '@/features/scheduling-constraints/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Scheduling Constraints',
  description: 'Manage exceptional room, cohort and institution scheduling restrictions.',
};

export default async function ConstraintsPage({
  searchParams,
}: {
  searchParams: Promise<{ academicPeriodId?: string }>;
}) {
  const [, params, workingContext] = await Promise.all([
    requireHodAccess(),
    searchParams,
    getWorkingAcademicPeriodContext(),
  ]);

  const selectedPeriod = workingContext.workingPeriod;
  const requestedMismatchPeriod =
    params.academicPeriodId && selectedPeriod && params.academicPeriodId !== selectedPeriod.id
      ? (workingContext.periods.find((period) => period.id === params.academicPeriodId) ?? null)
      : null;
  const selectedId = selectedPeriod && !workingContext.isReadOnlyPeriod ? selectedPeriod.id : null;
  const data = selectedId
    ? await getSchedulingConstraintData(selectedId)
    : null;

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Scheduling"
        title="Scheduling constraints"
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          selectedPeriod ? (
            <Badge variant={selectedPeriod.status === 'active' ? 'info' : 'warning'}>
              {selectedPeriod.code} — {selectedPeriod.name}
            </Badge>
          ) : undefined
        }
      />

      {requestedMismatchPeriod && selectedPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={selectedPeriod}
        />
      ) : null}

      {workingContext.isReadOnlyPeriod && selectedPeriod ? (
        <EmptyState
          icon={ShieldCheck}
          title={`${selectedPeriod.code} is closed`}
          description="Scheduling constraints are read-only on closed semesters. Switch to an Active or Planned semester in the top bar to update constraints."
        />
      ) : selectedId && data ? (
        <ConstraintWorkspace academicPeriodId={selectedId} data={data} />
      ) : (
        <EmptyState
          icon={ShieldCheck}
          title="No constraints to show"
          description="No active or planned Academic Period is available."
        />
      )}
    </div>
  );
}
