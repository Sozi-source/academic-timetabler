import type { Metadata } from 'next';
import { BarChart3 } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import { requireHodAccess } from '@/features/auth/authorization';
import {
  getInstitutionTrainerTimetableReportsData,
  getManualTrainerEntryOptions,
  getTimetableReportsData,
} from '@/features/timetable-reports/queries';
import { TimetableReportsWorkspace } from '@/features/timetable-reports/report-workspace';
import type { TimetableReportKind } from '@/features/timetable-reports/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Timetable Reports',
  description: 'Operational timetable, workload and room-utilization reports.',
};

const reportOptions: Array<{ value: TimetableReportKind; label: string }> = [
  { value: 'master', label: 'Master timetable' },
  { value: 'cohort', label: 'Cohort timetables' },
  { value: 'trainer', label: 'Trainer timetables' },
  { value: 'room', label: 'Room timetables' },
  { value: 'workload', label: 'Trainer workload' },
];

function isReportKind(value: string | undefined): value is TimetableReportKind {
  return reportOptions.some((option) => option.value === value);
}

export default async function TimetableReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ academicPeriodId?: string; report?: string }>;
}) {
  const [, params, workingContext] = await Promise.all([
    requireHodAccess(),
    searchParams,
    getWorkingAcademicPeriodContext(),
  ]);
  const workingPeriod = workingContext.workingPeriod;
  const selectedId = workingPeriod?.id ?? null;
  const requestedMismatchPeriod =
    params.academicPeriodId && workingPeriod && params.academicPeriodId !== workingPeriod.id
      ? (workingContext.periods.find((period) => period.id === params.academicPeriodId) ?? null)
      : null;
  const report: TimetableReportKind = isReportKind(params.report)
    ? params.report
    : 'master';
  const data = selectedId
    ? report === 'trainer' || report === 'workload'
      ? await getInstitutionTrainerTimetableReportsData(selectedId)
      : await getTimetableReportsData(selectedId)
    : null;
  const manualEntryOptions = selectedId && report === 'trainer'
    ? await getManualTrainerEntryOptions(selectedId)
    : undefined;

  return (
    <div className="admin-screen space-y-6">
      <PageHeader
        eyebrow="Enterprise reporting"
        title="Timetable reports"
        backHref="/timetable"
        backLabel="Timetabling"
        context={
          workingPeriod ? (
            <Badge variant={workingPeriod.status === 'active' ? 'info' : 'warning'}>
              {workingPeriod.code} — {workingPeriod.name}
            </Badge>
          ) : null
        }
        actions={
          <div className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary-soft px-3 text-xs font-semibold text-primary">
            <BarChart3 className="size-3.5" aria-hidden="true" />
            Operational intelligence
          </div>
        }
      />

      {requestedMismatchPeriod && workingPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={workingPeriod}
        />
      ) : null}

      <form method="get" className="grid gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm md:grid-cols-[1fr_1fr_auto] md:items-end">
        <div className="space-y-2">
          <span className="block text-xs font-semibold uppercase tracking-wide text-text-muted">
            Working semester
          </span>
          <p className="flex h-10 items-center rounded-xl border border-border bg-surface-subtle px-3 text-sm font-semibold text-text-primary">
            {workingPeriod ? `${workingPeriod.code} — ${workingPeriod.name}` : 'None selected'}
          </p>
        </div>

        <label className="text-xs font-semibold uppercase tracking-wide text-text-muted" htmlFor="report">
          Report type
          <select id="report" name="report" defaultValue={report} className="mt-2 h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm font-normal">
            {reportOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <button className="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground" type="submit">
          Load
        </button>
      </form>

      {selectedId && data ? (
        <TimetableReportsWorkspace academicPeriodId={selectedId} data={data} report={report} manualEntryOptions={manualEntryOptions} />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-text-muted">
          No Academic Period is available for reporting.
        </div>
      )}
    </div>
  );
}
