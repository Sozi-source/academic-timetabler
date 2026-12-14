import type { Metadata } from 'next';
import { FileChartColumn } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { isTimetableMutationAllowedStatus } from '@/features/academic-periods/selection';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { TimetablePublicationWorkspace } from '@/features/timetable-publication/publication-workspace';
import { getTimetableVersions } from '@/features/timetable-publication/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Published Timetables',
  description: 'Validate and publish incrementally versioned institutional timetables.',
};

export default async function PublishedTimetablesPage({
  searchParams,
}: {
  searchParams: Promise<{ academicPeriodId?: string; period?: string }>;
}) {
  await requireHodAccess();
  const [workingContext, params] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    searchParams,
  ]);
  const workingPeriod = workingContext.workingPeriod;
  const requestedId = params.academicPeriodId ?? params.period;
  const requestedPeriod =
    requestedId && workingPeriod && requestedId !== workingPeriod.id
      ? workingContext.periods.find((period) => period.id === requestedId) ?? null
      : null;

  const versions = workingPeriod ? await getTimetableVersions(workingPeriod.id) : [];

  return <div className="admin-screen space-y-5">
    <PageHeader
      eyebrow="Step 4 of 4"
      title="Timetable publication"
      backHref="/timetable"
      backLabel="Timetabling"
      context={
        workingPeriod ? (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={workingPeriod.status === 'active' ? 'success' : workingPeriod.status === 'planned' ? 'warning' : 'neutral'}>
              {workingPeriod.code}
            </Badge>
            <span className="text-xs font-medium text-text-muted">{workingPeriod.name}</span>
          </div>
        ) : undefined
      }
      actions={<Badge variant="primary"><FileChartColumn className="size-3.5"/> Direct publishing</Badge>}
    />

    {requestedPeriod && workingPeriod ? (
      <PeriodMismatchNotice requestedPeriod={requestedPeriod} workingPeriod={workingPeriod} />
    ) : null}

    {workingPeriod ? <TimetablePublicationWorkspace academicPeriodId={workingPeriod.id} academicPeriodName={workingPeriod.name} canPublish={isTimetableMutationAllowedStatus(workingPeriod.status)} versions={versions}/> : <EmptyState icon={FileChartColumn} title="No timetable to publish" description="No Academic Period is available." />}
  </div>;
}
