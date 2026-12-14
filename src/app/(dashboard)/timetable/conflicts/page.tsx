import type { Metadata } from 'next';
import { ShieldAlert } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { TimetableConflictCenter } from '@/features/timetable-conflicts/conflict-center';
import { getTimetableConflictCenterData } from '@/features/timetable-conflicts/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Timetable Conflict Centre',
  description: 'Detect, review and resolve timetable conflicts.',
};

export default async function TimetableConflictsPage({
  searchParams,
}: {
  searchParams: Promise<{ academicPeriodId?: string }>;
}) {
  const [, params, workingContext] = await Promise.all([
    requireHodAccess(),
    searchParams,
    getWorkingAcademicPeriodContext(),
  ]);

  const workingPeriod = workingContext.workingPeriod;
  const requestedMismatchPeriod =
    params.academicPeriodId && workingPeriod && params.academicPeriodId !== workingPeriod.id
      ? (workingContext.periods.find((period) => period.id === params.academicPeriodId) ?? null)
      : null;
  const selectedId = workingPeriod && !workingContext.isReadOnlyPeriod ? workingPeriod.id : null;
  const data = selectedId
    ? await getTimetableConflictCenterData(selectedId)
    : null;

  return (
    <div className="admin-screen space-y-5">
      <PageHeader
        eyebrow="Enterprise scheduling"
        title="Conflict resolution centre"
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          workingPeriod ? (
            <Badge variant={workingPeriod.status === 'active' ? 'info' : 'warning'}>
              {workingPeriod.code} — {workingPeriod.name}
            </Badge>
          ) : null
        }
        actions={<Badge variant="danger"><ShieldAlert className="size-3.5" /> Live validation</Badge>}
      />

      {requestedMismatchPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}

      {workingContext.isReadOnlyPeriod && workingPeriod ? (
        <EmptyState
          icon={ShieldAlert}
          title={`${workingPeriod.code} is closed`}
          description="Conflict resolution is disabled for closed semesters. Switch to an Active or Planned semester in the top bar."
        />
      ) : selectedId && data ? (
        <TimetableConflictCenter academicPeriodId={selectedId} data={data} />
      ) : (
        <EmptyState icon={ShieldAlert} title="No conflicts to review" description="No active or planned Academic Period is available." />
      )}
    </div>
  );
}
