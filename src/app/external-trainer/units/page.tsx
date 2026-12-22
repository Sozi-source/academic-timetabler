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
import { cn } from '@/lib/utils/cn';

const ATTENDANCE_SHEETS = [
  { type: 'class', label: 'Class', fullLabel: 'Class attendance' },
  { type: 'cat', label: 'CAT', fullLabel: 'CAT attendance' },
  { type: 'exam', label: 'Exam', fullLabel: 'Exam attendance' },
] as const;

export default async function ExternalTrainerUnitsPage() {
  const profile = await getAuthenticatedProfile();
  if (!profile) return null;

  const workspace = await getStaffWorkspace(profile.id);
  const allocations = workspace.allocations;
  const openEntryCount = allocations.filter((item) => item.exam?.trainerEntryOpen).length;
  const isSingle = allocations.length === 1;
  const isPair = allocations.length === 2;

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
            Enter marks or download printable attendance sheets for your assigned classes.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:shrink-0 sm:items-center">
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3 py-2 sm:flex-col sm:items-start sm:gap-0.5 sm:px-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5c726c]">
              Assigned
            </span>
            <span className="text-sm font-bold text-[#1c3a34] sm:text-base">
              {allocations.length}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2.5 rounded-xl border border-[#e3ece9] bg-[#f7faf9] px-3 py-2 sm:flex-col sm:items-start sm:gap-0.5 sm:px-3.5">
            <span className="text-[10px] font-semibold uppercase tracking-wide text-[#5c726c]">
              Entry open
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

      {allocations.length === 0 ? (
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
                : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
          )}
        >
          {allocations.map((allocation) => {
            const isOpen = Boolean(allocation.exam?.trainerEntryOpen);
            const marksHref = `/external-trainer/units/${allocation.allocationId}/assessment/${allocation.exam?.assessmentId ?? 'exam'}/marks`;

            return (
              <article
                key={allocation.allocationId}
                className="flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-[#dce7e4] bg-white shadow-sm transition duration-200 hover:border-[#9ec4bc] hover:shadow-md"
              >
                <div
                  className={cn(
                    'h-1 w-full',
                    isOpen ? 'bg-[#0f766e]' : 'bg-slate-200',
                  )}
                  aria-hidden="true"
                />

                {/* Main Unit Details & Primary CTA */}
                <div
                  className={cn(
                    'flex flex-1 flex-col gap-4 p-4 sm:p-5',
                    isSingle && 'md:flex-row md:items-center md:justify-between md:gap-6 md:p-6',
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#e8f4f2] text-[#0f766e]">
                        <GraduationCap className="size-4" aria-hidden="true" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#0f766e]">
                        {allocation.unitCode}
                      </span>
                      {isOpen ? (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-800 sm:ml-0">
                          <span className="size-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                          Entry open
                        </span>
                      ) : (
                        <span className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[10px] font-semibold text-slate-600 sm:ml-0">
                          <span className="size-1.5 rounded-full bg-slate-400" aria-hidden="true" />
                          Entry locked
                        </span>
                      )}
                    </div>

                    <h2
                      className={cn(
                        'mt-3 font-bold leading-snug tracking-tight text-[#173b35]',
                        isSingle ? 'text-lg sm:text-xl' : 'text-base sm:text-lg',
                      )}
                    >
                      {allocation.unitName}
                    </h2>
                    <p className="mt-1 text-xs font-medium text-[#60736e]">
                      {allocation.cohortName}
                    </p>
                  </div>

                  <div className={cn('shrink-0', isSingle ? 'md:w-44' : 'w-full')}>
                    <Link
                      href={marksHref}
                      className="inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-[#0f766e] px-4 text-xs font-semibold text-white shadow-xs transition duration-150 hover:bg-[#0b625b] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e] active:scale-[0.99]"
                    >
                      <span>{isOpen ? 'Enter marks' : 'Review marks'}</span>
                      <ChevronRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>

                {/* Inline Printable Attendance Sheets */}
                <div className="border-t border-[#ebf1ef] bg-[#f8fbfa] px-4 py-3 sm:px-5">
                  <div className="mb-2 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#5c726c]">
                    <ClipboardCheck className="size-3.5 text-[#0f766e]" aria-hidden="true" />
                    <span>Attendance sheets (PDF)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {ATTENDANCE_SHEETS.map((sheet) => (
                      <a
                        key={sheet.type}
                        href={`/api/staff/units/${allocation.allocationId}/attendance-sheet/${sheet.type}?format=pdf`}
                        title={`Download ${sheet.fullLabel} PDF`}
                        className="group inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#d9e4e1] bg-white px-2 py-1.5 text-[11px] font-semibold text-[#173b35] transition hover:border-[#0f766e]/40 hover:bg-[#eef6f4] hover:text-[#0f766e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0f766e]"
                      >
                        <span className="truncate">{sheet.label}</span>
                        <ArrowDownToLine
                          className="size-3.5 shrink-0 text-[#0f766e] transition-transform group-hover:translate-y-0.5"
                          aria-hidden="true"
                        />
                      </a>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
