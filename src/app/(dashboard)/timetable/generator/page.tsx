import type {
  Metadata,
} from 'next';
import {
  Sparkles,
} from 'lucide-react';

import {
  PeriodMismatchNotice,
} from '@/components/layout/period-mismatch-notice';
import {
  PageHeader,
} from '@/components/ui/page-header';
import {
  getWorkingAcademicPeriodContext,
} from '@/features/academic-periods/working-period-queries';
import {
  requireHodAccess,
} from '@/features/auth/authorization';
import {
  GeneratorWorkspace,
} from '@/features/timetable-generator/generator-workspace';
import {
  getGeneratorProtectedTimetable,
  getLatestTimetableGenerationRun,
} from '@/features/timetable-generator/queries';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Timetable Generator',
  description:
    'Automatically generate and review an institutional timetable before publication.',
};

export default async function TimetableGeneratorPage({
  searchParams,
}: {
  searchParams?: Promise<{ academicPeriodId?: string; period?: string }>;
}) {
  await requireHodAccess();

  const [workingContext, query] = await Promise.all([
    getWorkingAcademicPeriodContext(),
    searchParams ?? Promise.resolve({}),
  ]);

  const workingPeriod = workingContext.workingPeriod;

  const requestedPeriodId =
    (query as { academicPeriodId?: string; period?: string }).academicPeriodId ??
    (query as { academicPeriodId?: string; period?: string }).period;

  const requestedPeriod =
    requestedPeriodId && workingPeriod && requestedPeriodId !== workingPeriod.id
      ? workingContext.periods.find((period) => period.id === requestedPeriodId) ?? null
      : null;

  const [latestRun, protectedTimetable] = workingPeriod
    ? await Promise.all([
        getLatestTimetableGenerationRun(workingPeriod.id),
        getGeneratorProtectedTimetable(workingPeriod.id),
      ])
    : [null, null];

  return (
    <div className="admin-screen space-y-6">
      <PageHeader
        eyebrow="Step 2 of 4"
        title="Generate timetable"
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          workingPeriod ? (
            <span className="text-sm font-medium text-text-muted">
              {workingPeriod.code} · {workingPeriod.name}
            </span>
          ) : (
            <span className="text-sm text-text-muted">
              No active or planned semester
            </span>
          )
        }
        actions={
          <div className="inline-flex items-center gap-2 rounded-xl bg-primary-soft px-3 py-2 text-sm font-semibold text-primary">
            <Sparkles
              className="size-4"
              aria-hidden="true"
            />
            Automatic
          </div>
        }
      />

      {requestedPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}

      <GeneratorWorkspace
        workingPeriod={workingPeriod}
        latestRun={latestRun}
        protectedTimetable={protectedTimetable}
      />
    </div>
  );
}
