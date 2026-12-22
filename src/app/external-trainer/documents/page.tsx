import { ArrowDownToLine, ClipboardCheck, FileText } from 'lucide-react';

import { getAuthenticatedProfile } from '@/features/auth/queries';
import { getStaffWorkspace } from '@/features/staff-assessment/queries';
import { groupStaffUnitAllocations } from '@/features/staff-assessment/unit-grouping';
import { createAdminClient } from '@/lib/supabase/admin';
import { cn } from '@/lib/utils/cn';

const attendanceRegisters = [
  { type: 'class', label: 'Class attendance', detail: 'Teaching sessions' },
  { type: 'cat', label: 'CAT attendance', detail: 'Continuous assessment' },
  { type: 'exam', label: 'Exam attendance', detail: 'Examination session' },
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

export default async function ExternalTrainerDocumentsPage() {
  const profile = await getAuthenticatedProfile();
  if (!profile) return null;

  const workspace = await getStaffWorkspace(profile.id);
  const rawUnits = groupStaffUnitAllocations(workspace.allocations);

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
      // Fallback to academicPeriodName from workspace.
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

  return (
    <div className="space-y-5 sm:space-y-6">
      <header className={cn('px-1', isSingle && 'mx-auto max-w-3xl')}>
        <h1 className="text-xl font-bold tracking-tight text-text-primary sm:text-2xl">
          Attendance registers
        </h1>
        <p className="mt-0.5 text-xs text-text-muted">
          Download printable PDF signing sheets for your assigned classes.
        </p>
      </header>

      {units.length === 0 ? (
        <section className="mx-auto max-w-xl rounded-2xl border border-border bg-white px-5 py-14 text-center shadow-xs sm:px-8">
          <FileText className="mx-auto size-9 text-text-muted" aria-hidden="true" />
          <h2 className="mt-4 text-base font-bold text-text-primary">No registers available</h2>
          <p className="mt-2 text-sm text-text-muted">Registers will appear here when teaching units are assigned.</p>
        </section>
      ) : (
        <section
          aria-label="Unit attendance registers"
          className={cn(
            'grid items-stretch gap-4',
            isSingle ? 'mx-auto max-w-3xl grid-cols-1' : 'grid-cols-1 md:grid-cols-2',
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

            return (
              <article
                key={unit.primaryAllocationId}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-border/80 bg-white shadow-xs"
              >
                <header className="flex items-start gap-3 border-b border-border/70 bg-surface-subtle/70 p-4 sm:p-5">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white text-primary shadow-xs">
                    <ClipboardCheck className="size-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-xs font-bold tracking-wide text-primary">
                        {unit.unitCode}
                      </p>
                      <span
                        className={cn(
                          'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold',
                          isActivePeriod
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : isPlannedPeriod
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-white text-slate-600',
                        )}
                      >
                        <span>{meta.code || meta.name}</span>
                        <span className="font-sans opacity-75">· {periodStatusLabel(meta.status)}</span>
                      </span>
                    </div>
                    <h2 className="mt-1 text-base font-bold leading-snug text-text-primary sm:text-lg">
                      {unit.unitName}
                    </h2>
                  </div>
                </header>
                <div className="flex-1 space-y-4 p-4 sm:p-5">
                  {unit.allAllocationIds.map((allocationId, index) => (
                    <section
                      key={allocationId}
                      aria-label={`Registers for ${unit.cohortNames[index] ?? unit.cohortName}`}
                      className="rounded-xl border border-border/70 p-4"
                    >
                      <div className="mb-3 flex items-center gap-2">
                        <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
                        <h3 className="text-sm font-bold text-text-primary">
                          {unit.cohortNames[index] ?? unit.cohortName}
                        </h3>
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        {attendanceRegisters.map((register) => (
                          <a
                            key={register.type}
                            href={`/api/staff/units/${allocationId}/attendance-sheet/${register.type}?format=pdf`}
                            className="group flex min-h-14 items-center justify-between gap-2 rounded-xl border border-border bg-white px-3 py-2.5 text-left transition hover:border-primary/35 hover:bg-primary-subtle/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:min-h-20 sm:flex-col sm:items-start sm:justify-center sm:px-3.5"
                          >
                            <span className="min-w-0">
                              <span className="block text-xs font-bold leading-4 text-text-primary">
                                {register.label}
                              </span>
                              <span className="mt-1 hidden text-[10px] leading-4 text-text-muted sm:block">
                                {register.detail}
                              </span>
                            </span>
                            <ArrowDownToLine
                              className="size-4 shrink-0 text-primary transition group-hover:translate-y-0.5"
                              aria-hidden="true"
                            />
                          </a>
                        ))}
                      </div>
                    </section>
                  ))}
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
