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
import {
  filterTrainerTimetableData,
  getTrainerFilterOptions,
  normalizeTrainerScope,
} from '@/features/timetable-reports/trainer-filter';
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
  searchParams: Promise<{
    academicPeriodId?: string;
    report?: string;
    trainerScope?: string;
    trainerId?: string;
  }>;
}) {
  const [profile, params, workingContext] = await Promise.all([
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
  const rawTrainerScope = report === 'trainer' ? normalizeTrainerScope(params.trainerScope) : 'all';
  const requestedTrainerId = report === 'trainer' ? params.trainerId?.trim() || null : null;
  const rawData = selectedId
    ? report === 'trainer' || report === 'workload'
      ? await getInstitutionTrainerTimetableReportsData(selectedId)
      : await getTimetableReportsData(selectedId)
    : null;
  const trainerOptions = report === 'trainer' && rawData
    ? getTrainerFilterOptions(rawData)
    : [];
  const effectiveTrainerScope = requestedTrainerId && rawTrainerScope === 'all'
    ? 'single'
    : rawTrainerScope === 'single' && !requestedTrainerId
      ? 'all'
      : rawTrainerScope;
  const data = rawData && report === 'trainer'
    ? filterTrainerTimetableData(rawData, {
        scope: effectiveTrainerScope,
        departmentId: profile.activeDepartmentId,
        departmentName: profile.departmentName,
        trainerId: requestedTrainerId,
      })
    : rawData;
  const trainerScopeLabel = report === 'trainer'
    ? effectiveTrainerScope === 'department'
      ? `${profile.departmentName} trainers only`
      : effectiveTrainerScope === 'single'
        ? (data?.byTrainer[0]?.label ?? 'selected trainer')
        : 'all trainers'
    : undefined;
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

      <form
        method="get"
        className={`grid gap-4 rounded-2xl border border-border bg-surface p-4 shadow-sm md:items-end ${
          report === 'trainer'
            ? 'md:grid-cols-[1fr_1fr_1fr_1fr_auto]'
            : 'md:grid-cols-[1fr_1fr_auto]'
        }`}
      >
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

        {report === 'trainer' ? (
          <>
            <label className="text-xs font-semibold uppercase tracking-wide text-text-muted" htmlFor="trainerScope">
              Trainer scope
              <select
                id="trainerScope"
                name="trainerScope"
                defaultValue={rawTrainerScope}
                className="mt-2 h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm font-normal"
              >
                <option value="all">All trainers</option>
                <option value="department">{profile.departmentName} only</option>
                <option value="single">Specific trainer</option>
              </select>
            </label>

            <label className="text-xs font-semibold uppercase tracking-wide text-text-muted" htmlFor="trainerId">
              Specific trainer
              <select
                id="trainerId"
                name="trainerId"
                defaultValue={requestedTrainerId ?? ''}
                className="mt-2 h-10 w-full rounded-xl border border-border-strong bg-surface px-3 text-sm font-normal"
              >
                <option value="">All / select trainer</option>
                {trainerOptions.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        ) : null}

        <button className="h-10 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground" type="submit">
          Load
        </button>
      </form>

      {selectedId && data ? (
        <TimetableReportsWorkspace
          academicPeriodId={selectedId}
          data={data}
          report={report}
          manualEntryOptions={manualEntryOptions}
          trainerScope={effectiveTrainerScope}
          trainerId={requestedTrainerId}
          trainerScopeLabel={trainerScopeLabel}
        />
      ) : (
        <div className="rounded-2xl border border-dashed border-border p-10 text-center text-sm text-text-muted">
          No Academic Period is available for reporting.
        </div>
      )}
    </div>
  );
}
