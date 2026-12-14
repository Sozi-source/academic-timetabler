import type { Metadata } from 'next';
import { Lock, PencilRuler } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { EmptyState } from '@/components/ui/empty-state';
import { PageHeader } from '@/components/ui/page-header';
import { isTimetableMutationAllowedStatus } from '@/features/academic-periods/selection';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import { TimetableEditorWorkspace } from '@/features/timetable-editor/editor-workspace';
import { getTimetableEditorData } from '@/features/timetable-editor/queries';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Timetable Editor',
  description: 'Safely move and lock generated timetable sessions.',
};

export default async function TimetableEditorPage({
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

  const data = workingPeriod
    ? await getTimetableEditorData(workingPeriod.id)
    : null;
  const isReadOnly = Boolean(
    workingPeriod && !isTimetableMutationAllowedStatus(workingPeriod.status),
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Timetable Editor"
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          workingPeriod ? (
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant={workingPeriod.status === 'active' ? 'success' : workingPeriod.status === 'planned' ? 'warning' : 'neutral'}>
                {workingPeriod.code}
              </Badge>
              <span className="text-xs font-medium text-text-muted">
                {workingPeriod.name}
              </span>
            </div>
          ) : undefined
        }
      />

      {requestedPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}

      {isReadOnly && workingPeriod ? (
        <Alert variant="info" icon={Lock} title={`${workingPeriod.code} is ${workingPeriod.status}`}>
          Closed semesters are read-only for timetable edits. Switch to an active or planned Working Semester in the header to edit sessions.
        </Alert>
      ) : null}

      {workingPeriod && data ? (
        <TimetableEditorWorkspace academicPeriodId={workingPeriod.id} data={data} />
      ) : (
        <EmptyState
          icon={PencilRuler}
          title="No timetable to review"
          description="No Academic Period is currently selected."
        />
      )}
    </div>
  );
}
