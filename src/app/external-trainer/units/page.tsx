import {
  ArrowDownToLine,
  BookOpenCheck,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react';
import Link from 'next/link';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { getStaffWorkspace } from '@/features/staff-assessment/queries';
import { groupStaffUnitAllocations } from '@/features/staff-assessment/unit-grouping';
import { createAdminClient } from '@/lib/supabase/admin';
import { cn } from '@/lib/utils/cn';

const ATTENDANCE_SHEETS = [
  { type: 'class', label: 'Class', sublabel: 'Lesson roll', fullLabel: 'Class attendance sheet' },
  { type: 'cat', label: 'CAT', sublabel: 'Signing sheet', fullLabel: 'CAT attendance sheet' },
  { type: 'exam', label: 'Exam', sublabel: 'Signing sheet', fullLabel: 'Exam attendance sheet' },
] as const;

interface PeriodMeta {
  id: string;
  code: string;
  name: string;
  status: string;
}

function periodSortRank(status: string): number {
  if (status === 'active') return 0;
  if (status === 'planned') return 1;
  return 2;
}

function periodStatusLabel(status: string): string {
  if (status === 'active') return 'Active';
  if (status === 'planned') return 'Planned';
  return 'Closed';
}

export default async function ExternalTrainerUnitsPage() {
  const profile = await getAuthenticatedProfile();
  if (!profile) return null;

  const workspace = await getStaffWorkspace(profile.id);
  const allocations = workspace.allocations;
  const allocationById = new Map(allocations.map((item) => [item.allocationId, item]));
  const rawUnits = groupStaffUnitAllocations(allocations);
  const openEntryCount = allocations.filter((item) => item.exam?.trainerEntryOpen).length;

  const periodIds = [...new Set(rawUnits.map((unit) => unit.academicPeriodId).filter(Boolean))];
  const periodMetaById = new Map<string, PeriodMeta>();

  if (periodIds.length > 0) {
    try {
      const admin = createAdminClient({ timeoutMs: 10_000 });
      const { data: periods } = await admin
        .from('academic_periods')
        .select('id,code,name,status')
        .in('id', periodIds);

      for (const period of (periods ?? []) as PeriodMeta[]) {
        periodMetaById.set(period.id, period);
      }
    } catch {
      // Fallback to academicPeriodName from workspace if metadata query fails.
    }
  }

  const units = [...rawUnits].sort((a, b) => {
    const metaA = periodMetaById.get(a.academicPeriodId);
    const metaB = periodMetaById.get(b.academicPeriodId);
    const rankDiff =
      periodSortRank(metaA?.status ?? 'active') -
      periodSortRank(metaB?.status ?? 'active');
    if (rankDiff !== 0) return rankDiff;
    const codeDiff = (metaA?.code || a.academicPeriodName || '').localeCompare(
      metaB?.code || b.academicPeriodName || '',
    );
    if (codeDiff !== 0) return codeDiff;
    return a.unitName.localeCompare(b.unitName);
  });

  const isSingle = units.length === 1;
  const isPair = units.length === 2;

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Compact Header & Status Strip */}
      <header
        className={cn(
          'flex flex-col gap-3 rounded-2xl border border-[#e3ece9] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5',
          isSingle && 'mx-auto max-w-3xl',
        )}
      >
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-[#1c3a34] sm:text-2xl">
            My Units
          </h1>
          <p className="mt-0.5 text-xs text-[#5c726c]">
            Enter marks or download printable attendance sheets.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <div className="flex flex-col rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3 py-2 sm:px-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5c726c]">
              Units
            </span>
            <span className="text-sm font-bold text-[#1c3a34] sm:text-base">
              {units.length}
            </span>
          </div>
          <div className="flex flex-col rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3 py-2 sm:px-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5c726c]">
              Cohorts
            </span>
            <span className="text-sm font-bold text-[#1c3a34] sm:text-base">
              {allocations.length}
            </span>
          </div>
          <div className="flex flex-col rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3 py-2 sm:px-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5c726c]">
              Open
            </span>
            <span
              className={cn(
                'text-sm font-bold sm:text-base',
                openEntryCount > 0 ? 'text-emerald-700' : 'text-[#5c726c]',
              )}
            >
              {openEntryCount}
            </span>
          </div>
        </div>
      </header>

      {units.length === 0 ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-[#e8e4dc] bg-white px-5 py-12 text-center shadow-xs sm:px-8">
          <BookOpenCheck className="mx-auto size-9 text-[#879691]" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-[#1c3a34]">No units assigned</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#5c726c]">
            Units will appear here after the department assigns your teaching allocation.
          </p>
        </section>
      ) : (
        <section
          aria-label="Assigned units"
          className={cn(
            'grid items-stretch gap-4',
            isSingle
              ? 'mx-auto max-w-3xl grid-cols-1'
              : isPair
                ? 'grid-cols-1 md:grid-cols-2'
                : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
          )}
        >
          {units.map((unit) => {
            const meta = periodMetaById.get(unit.academicPeriodId) ?? {
              id: unit.academicPeriodId,
              code: '',
              name: unit.academicPeriodName || 'Academic Period',
              status: 'active',
            };
            const isActivePeriod = meta.status === 'active';
            const isPlannedPeriod = meta.status === 'planned';
            const cohortAllocations = unit.allAllocationIds
              .map((id) => allocationById.get(id))
              .filter((item): item is NonNullable<typeof item> => Boolean(item));
            const uniqueCodes = [
              ...new Set(cohortAllocations.map((item) => item.unitCode).filter(Boolean)),
            ];
            const hasAnyOpen = cohortAllocations.some(
              (item) => item.exam?.trainerEntryOpen,
            );
            const cohortCount = cohortAllocations.length;

            return (
              <article
                key={unit.primaryAllocationId}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-[#dce7e4] bg-white shadow-sm transition duration-200 hover:border-[#9ec4bc] hover:shadow-md"
              >
                <div
                  className={cn(
                    'h-1 w-full',
                    hasAnyOpen ? 'bg-[#0f766e]' : 'bg-slate-200',
                  )}
                  aria-hidden="true"
                />

                {/* Consolidated Unit Header with Semester Badge */}
                <header className="flex items-start justify-between gap-3 border-b border-[#ebf1ef] p-4 sm:p-5">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f4f2] text-[#0f766e]">
                      <GraduationCap className="size-4.5" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                          {uniqueCodes.join(' · ') || unit.unitCode}
                        </span>
                        <span
                          className={cn(
                            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold',
                            isActivePeriod
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : isPlannedPeriod
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-slate-200 bg-slate-50 text-slate-600',
                          )}
                        >
                          <span>{meta.code || meta.name}</span>
                          <span className="font-sans opacity-75">· {periodStatusLabel(meta.status)}</span>
                        </span>
                      </div>
                      <h2 className="mt-1 text-base font-bold leading-snug tracking-tight text-[#173b35] sm:text-lg">
                        {unit.unitName}
                      </h2>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-[#dce7e4] bg-[#f7faf9] px-2.5 py-0.5 text-[10px] font-semibold text-[#5c726c]">
                    {cohortCount} {cohortCount === 1 ? 'cohort' : 'cohorts'}
                  </span>
                </header>

                {/* Per-Cohort Rows Inside One Card */}
                <div className="flex flex-1 flex-col divide-y divide-[#ebf1ef]">
                  {cohortAllocations.map((allocation) => {
                    const isOpen = Boolean(allocation.exam?.trainerEntryOpen);
                    const marksHref = `/external-trainer/units/${allocation.allocationId}/assessment/${allocation.exam?.assessmentId ?? 'exam'}/marks`;

                    return (
                      <div key={allocation.allocationId} className="flex flex-1 flex-col justify-between gap-3 p-4 sm:p-5">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[#173b35]">
                              {allocation.cohortName}
                            </span>
                            {uniqueCodes.length > 1 ? (
                              <span className="rounded-md bg-[#f2f6f5] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#5c726c]">
                                {allocation.unitCode}
                              </span>
                            ) : null}
                            {isOpen ? (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                                <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                                Entry open
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                <span className="size-1.5 rounded-full bg-slate-400" aria-hidden="true" />
                                Entry locked
                              </span>
                            )}
                          </div>

                          <Link
                            href={marksHref}
                            className="inline-flex h-9 w-full shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#0f766e] px-4 text-xs font-semibold text-white shadow-xs transition duration-150 hover:bg-[#0b625b] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] active:scale-[0.99] sm:w-auto"
                          >
                            <span>{isOpen ? 'Enter marks' : 'Review marks'}</span>
                            <ChevronRight className="size-3.5" aria-hidden="true" />
                          </Link>
                        </div>

                        <div className="space-y-2 border-t border-[#ebf1ef] pt-3">
                          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5c726c]">
                            <ClipboardCheck className="size-3.5 text-[#0f766e]" aria-hidden="true" />
                            Printable attendance sheets (PDF)
                          </span>
                          <div className="grid grid-cols-3 gap-2">
                            {ATTENDANCE_SHEETS.map((sheet) => (
                              <a
                                key={sheet.type}
                                href={`/api/staff/units/${allocation.allocationId}/attendance-sheet/${sheet.type}?format=pdf`}
                                title={`Download ${sheet.fullLabel} (PDF) for ${allocation.cohortName}`}
                                className="group flex min-h-12 flex-col items-center justify-center rounded-xl border border-[#d9e4e1] bg-[#f8fbfa] px-2 py-1.5 text-center transition hover:border-[#0f766e]/40 hover:bg-[#eef6f4] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e]"
                              >
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold leading-tight text-[#173b35] group-hover:text-[#0f766e]">
                                  <span>{sheet.label}</span>
                                  <ArrowDownToLine
                                    className="size-3 shrink-0 text-[#0f766e] transition-transform group-hover:translate-y-0.5"
                                    aria-hidden="true"
                                  />
                                </span>
                                <span className="mt-0.5 text-[10px] leading-tight text-[#5c726c]">
                                  {sheet.sublabel}
                                </span>
                              </a>
                            ))}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
