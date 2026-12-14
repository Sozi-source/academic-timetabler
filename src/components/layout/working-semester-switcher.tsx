'use client';

import { CalendarRange, ChevronDown, Loader2, Lock, RotateCcw } from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { toast } from 'sonner';

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { setWorkingAcademicPeriodAction } from '@/features/academic-periods/working-period-actions';
import type { WorkingAcademicPeriodSummary } from '@/features/academic-periods/working-period-types';
import { cn } from '@/lib/utils/cn';

import { useWorkingSemester } from './working-semester-context';

const periodDateFormatter = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatPeriodSpan(startsOn: string, endsOn: string): string {
  const start = new Date(`${startsOn}T00:00:00.000Z`);
  const end = new Date(`${endsOn}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return '';
  }
  return `${periodDateFormatter.format(start)} – ${periodDateFormatter.format(end)}`;
}

function statusPillMeta(period: WorkingAcademicPeriodSummary) {
  if (period.status === 'active') {
    return {
      label: 'Live',
      dotClass: 'bg-emerald-600',
      badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300/80',
      triggerClass:
        'border-emerald-300/80 bg-emerald-50/90 text-emerald-950 hover:bg-emerald-100/80',
    };
  }
  if (period.status === 'planned') {
    return {
      label: 'Planned',
      dotClass: 'bg-amber-600',
      badgeClass: 'bg-amber-100 text-amber-950 border-amber-300',
      triggerClass:
        'border-amber-400 bg-amber-50 text-amber-950 ring-1 ring-amber-300/60 hover:bg-amber-100',
    };
  }
  return {
    label: 'Closed',
    dotClass: 'bg-sky-600',
    badgeClass: 'bg-sky-100 text-sky-950 border-sky-300',
    triggerClass:
      'border-sky-300 bg-sky-50 text-sky-950 ring-1 ring-sky-200 hover:bg-sky-100',
  };
}

export function stripPeriodQueryParams(
  pathname: string,
  search: string,
): string | null {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const hadPeriodParam =
    params.has('academicPeriodId') ||
    params.has('period') ||
    params.has('periodId');
  if (!hadPeriodParam) return null;
  params.delete('academicPeriodId');
  params.delete('period');
  params.delete('periodId');
  const nextQuery = params.toString();
  return nextQuery ? `${pathname}?${nextQuery}` : pathname;
}

export function WorkingSemesterSwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const { periods, workingPeriod, livePeriod, isNonLiveWorkingPeriod } =
    useWorkingSemester();
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function handleSelectPeriod(nextPeriodId: string | null) {
    if (nextPeriodId && workingPeriod && nextPeriodId === workingPeriod.id) {
      return;
    }

    startTransition(async () => {
      const result = await setWorkingAcademicPeriodAction(nextPeriodId);
      if (!result.ok) {
        toast.error(result.message);
        return;
      }

      const selected = nextPeriodId
        ? periods.find((item) => item.id === nextPeriodId)
        : livePeriod;
      if (selected) {
        toast.success(`Working semester switched to ${selected.code} (${selected.name})`);
      }

      const cleanedUrl =
        typeof window !== 'undefined'
          ? stripPeriodQueryParams(pathname, window.location.search)
          : null;
      if (cleanedUrl) {
        router.replace(cleanedUrl, { scroll: false });
      }
      router.refresh();
    });
  }

  if (periods.length === 0) {
    return (
      <Link
        href="/timetable/academic-periods"
        className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-950 transition hover:bg-amber-100"
      >
        <CalendarRange className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Set semester</span>
      </Link>
    );
  }

  const activeMeta = workingPeriod ? statusPillMeta(workingPeriod) : null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          disabled={isPending}
          className={cn(
            'inline-flex h-9 max-w-[14.5rem] items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold shadow-2xs transition cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border disabled:opacity-60 sm:max-w-[19rem] sm:px-3',
            activeMeta?.triggerClass ??
              'border-border bg-surface text-text-primary hover:bg-surface-subtle',
          )}
        >
          <span className="sr-only">Working semester: </span>
          {isPending ? (
            <Loader2 className="size-3.5 shrink-0 animate-spin" aria-hidden="true" />
          ) : workingPeriod?.status === 'closed' ? (
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <CalendarRange className="size-3.5 shrink-0" aria-hidden="true" />
          )}

          <span className="truncate font-bold">
            {workingPeriod
              ? compact
                ? workingPeriod.code
                : `${workingPeriod.code}`
              : 'Select semester'}
          </span>

          {activeMeta ? (
            <span
              className={cn(
                'hidden shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide sm:inline-flex',
                activeMeta.badgeClass,
              )}
            >
              <span
                className={cn('size-1.5 rounded-full', activeMeta.dotClass)}
                aria-hidden="true"
              />
              {activeMeta.label}
            </span>
          ) : null}

          <ChevronDown className="size-3.5 shrink-0 opacity-75" aria-hidden="true" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-80 p-2">
        <DropdownMenuLabel className="flex items-center justify-between">
          <span>Working Semester</span>
          <span className="font-normal normal-case tracking-normal text-[11px] text-text-subtle">
            Stays active until switched
          </span>
        </DropdownMenuLabel>

        <DropdownMenuRadioGroup
          value={workingPeriod?.id ?? ''}
          onValueChange={(value) => handleSelectPeriod(value)}
        >
          {periods.map((period) => {
            const meta = statusPillMeta(period);
            const span = formatPeriodSpan(period.startsOn, period.endsOn);

            return (
              <DropdownMenuRadioItem
                key={period.id}
                value={period.id}
                className="items-start py-2 pr-2"
              >
                <div className="flex min-w-0 flex-1 items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-text-primary">
                      {period.code}
                    </p>
                    <p className="truncate text-[11px] text-text-muted">
                      {period.name}
                      {span ? ` · ${span}` : ''}
                    </p>
                  </div>

                  <span
                    className={cn(
                      'mt-0.5 shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                      meta.badgeClass,
                    )}
                  >
                    {meta.label}
                  </span>
                </div>
              </DropdownMenuRadioItem>
            );
          })}
        </DropdownMenuRadioGroup>

        {isNonLiveWorkingPeriod && livePeriod ? (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              onSelect={() => handleSelectPeriod(livePeriod.id)}
              className="text-xs font-semibold text-emerald-800 focus:bg-emerald-50 focus:text-emerald-950"
            >
              <RotateCcw className="size-3.5" aria-hidden="true" />
              <span>Switch back to Live ({livePeriod.code})</span>
            </DropdownMenuItem>
          </>
        ) : null}

        <DropdownMenuSeparator />
        <DropdownMenuItem asChild className="text-xs font-semibold">
          <Link href="/timetable/academic-periods">
            <CalendarRange className="size-3.5" aria-hidden="true" />
            <span>Manage academic periods</span>
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
