import {
  ArrowDownToLine,
  BookOpenCheck,
  CalendarRange,
  ChevronRight,
  ClipboardCheck,
  GraduationCap,
} from 'lucide-react';
import Link from 'next/link';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { getStaffWorkspace } from '@/features/staff-assessment/queries';
import {
  groupStaffUnitAllocations,
  type GroupedStaffUnitAllocation,
} from '@/features/staff-assessment/unit-grouping';
import { createAdminClient } from '@/lib/supabase/admin';
import { cn } from '@/lib/utils/cn';

const ATTENDANCE_SHEETS = [
  { type: 'class', label: 'Class', fullLabel: 'Class attendance' },
  { type: 'cat', label: 'CAT', fullLabel: 'CAT attendance' },
  { type: 'exam', label: 'Exam', fullLabel: 'Exam attendance' },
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
  const units = groupStaffUnitAllocations(allocations);
  const openEntryCount = allocations.filter((item) => item.exam?.trainerEntryOpen).length;

  const periodIds = [...new Set(units.map((unit) => unit.academicPeriodId).filter(Boolean))];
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

  const sectionsMap = new Map<
    string,
    { meta: PeriodMeta; units: GroupedStaffUnitAllocation[] }
  >();

  for (const unit of units) {
    const meta = periodMetaById.get(unit.academicPeriodId) ?? {
      id: unit.academicPeriodId,
      code: '',
      name: unit.academicPeriodName || 'Academic Period',
      status: 'active',
    };
    const existing = sectionsMap.get(unit.academicPeriodId);
    if (existing) {
      existing.units.push(unit);
    } else {
      sectionsMap.set(unit.academicPeriodId, { meta, units: [unit] });
    }
  }

  const sections = [...sectionsMap.values()].sort((a, b) => {
    const rankDiff = periodSortRank(a.meta.status) - periodSortRank(b.meta.status);
    if (rankDiff !== 0) return rankDiff;
    return (a.meta.code || a.meta.name).localeCompare(b.meta.code || b.meta.name);
  });

  return (
    <div className="space-y-6">
      {/* Compact Header & Status Strip */}
      <header className="flex flex-col gap-3 rounded-2xl border border-[#e3ece9] bg-white p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between sm:p-5">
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

      {sections.length === 0 ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-[#e8e4dc] bg-white px-5 py-12 text-center shadow-xs sm:px-8">
          <BookOpenCheck className="mx-auto size-9 text-[#879691]" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-[#1c3a34]">No units assigned</h2>
          <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-[#5c726c]">
            Units will appear here after the department assigns your teaching allocation.
          </p>
        </section>
      ) : (
        <div className="space-y-7">
          {sections.map(({ meta, units: sectionUnits }) => {
            const isSingle = sectionUnits.length === 1;
            const isPair = sectionUnits.length === 2;
            const isActive = meta.status === 'active';
            const isPlanned = meta.status === 'planned';

            return (
              <section key={meta.id} className="space-y-3" aria-label={meta.name}>
                {/* Semester Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#dde7e4] pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-[#e8f4f2] text-[#0f766e]">
                      <CalendarRange className="size-3.5" aria-hidden="true" />
                    </span>
                    {meta.code ? (
                      <span className="rounded-md bg-[#0b4f4a] px-2 py-0.5 font-mono text-[11px] font-bold tracking-wide text-white">
                        {meta.code}
                      </span>
                    ) : null}
                    <h2 className="text-sm font-bold text-[#173b35] sm:text-base">
                      {meta.name}
                    </h2>
                    <span
                      className={cn(
                        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                        isActive
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                          : isPlanned
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-slate-50 text-slate-600',
                      )}
                    >
                      <span
                        className={cn(
                          'size-1.5 rounded-full',
                          isActive
                            ? 'bg-emerald-600'
                            : isPlanned
                              ? 'bg-amber-500'
                              : 'bg-slate-400',
                        )}
                        aria-hidden="true"
                      />
                      {periodStatusLabel(meta.status)}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-[#5c726c]">
                    {sectionUnits.length} {sectionUnits.length === 1 ? 'unit' : 'units'}
                  </span>
                </div>

                {/* Adaptive Grid Per Semester */}
                <div
                  className={cn(
                    'grid items-stretch gap-4',
                    isSingle
                      ? 'max-w-3xl grid-cols-1'
                      : isPair
                        ? 'grid-cols-1 md:grid-cols-2'
                        : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
                  )}
                >
                  {sectionUnits.map((unit) => {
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

                        {/* Consolidated Unit Header */}
                        <header className="flex items-start justify-between gap-3 border-b border-[#ebf1ef] p-4 sm:p-5">
                          <div className="flex min-w-0 items-start gap-3">
                            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-[#e8f4f2] text-[#0f766e]">
                              <GraduationCap className="size-4.5" aria-hidden="true" />
                            </span>
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                                  {uniqueCodes.join(' · ') || unit.unitCode}
                                </p>
                                {meta.code ? (
                                  <span className="rounded bg-[#f0f5f3] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#4d645e]">
                                    {meta.code}
                                  </span>
                                ) : null}
                              </div>
                              <h3 className="mt-0.5 text-base font-bold leading-snug tracking-tight text-[#173b35] sm:text-lg">
                                {unit.unitName}
                              </h3>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full border border-[#dce7e4] bg-[#f7faf9] px-2.5 py-0.5 text-[10px] font-semibold text-[#5c726c]">
                            {cohortCount} {cohortCount === 1 ? 'cohort' : 'cohorts'}
                          </span>
                        </header>

                        {/* Per-Cohort Rows Inside One Card */}
                        <div className="flex-1 divide-y divide-[#ebf1ef]">
                          {cohortAllocations.map((allocation) => {
                            const isOpen = Boolean(allocation.exam?.trainerEntryOpen);
                            const marksHref = `/external-trainer/units/${allocation.allocationId}/assessment/${allocation.exam?.assessmentId ?? 'exam'}/marks`;

                            return (
                              <div key={allocation.allocationId} className="space-y-3 p-4 sm:p-5">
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

                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#5c726c]">
                                    <ClipboardCheck className="size-3 text-[#0f766e]" aria-hidden="true" />
                                    PDFs
                                  </span>
                                  <div className="grid flex-1 grid-cols-3 gap-2">
                                    {ATTENDANCE_SHEETS.map((sheet) => (
                                      <a
                                        key={sheet.type}
                                        href={`/api/staff/units/${allocation.allocationId}/attendance-sheet/${sheet.type}?format=pdf`}
                                        title={`Download ${sheet.fullLabel} PDF for ${allocation.cohortName}`}
                                        className="group inline-flex min-h-8.5 items-center justify-center gap-1 rounded-lg border border-[#d9e4e1] bg-[#f8fbfa] px-2 py-1 text-[11px] font-semibold text-[#173b35] transition hover:border-[#0f766e]/40 hover:bg-[#eef6f4] hover:text-[#0f766e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e]"
                                      >
                                        <span className="truncate">{sheet.label}</span>
                                        <ArrowDownToLine
                                          className="size-3 shrink-0 text-[#0f766e] transition-transform group-hover:translate-y-0.5"
                                          aria-hidden="true"
                                        />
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
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
