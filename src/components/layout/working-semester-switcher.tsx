'use client';

import * as PopoverPrimitive from '@radix-ui/react-popover';
import {
  CalendarRange,
  Check,
  ChevronDown,
  Loader2,
  Lock,
  RotateCcw,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  formatWorkingSemesterSubtitle,
  groupWorkingAcademicPeriodsByYear,
  resolveDefaultWorkingYearKey,
} from '@/features/academic-periods/selection';
import { setWorkingAcademicPeriodAction } from '@/features/academic-periods/working-period-actions';
import type { WorkingAcademicPeriodSummary } from '@/features/academic-periods/working-period-types';
import { cn } from '@/lib/utils/cn';

import { useWorkingSemester } from './working-semester-context';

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

function SemesterOptionList({
  yearLabel,
  periods,
  selectedId,
  disabled,
  onSelect,
}: {
  yearLabel: string;
  periods: WorkingAcademicPeriodSummary[];
  selectedId: string | null;
  disabled: boolean;
  onSelect: (periodId: string) => void;
}) {
  return (
    <div
      role="group"
      aria-label={`Semesters in ${yearLabel}`}
      className="max-h-[min(16rem,50dvh)] space-y-1.5 overflow-y-auto"
    >
      {periods.map((period) => {
        const meta = statusPillMeta(period);
        const subtitle = formatWorkingSemesterSubtitle(period);
        const isSelected = period.id === selectedId;

        return (
          <button
            key={period.id}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => onSelect(period.id)}
            className={cn(
              'flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border disabled:pointer-events-none disabled:opacity-60',
              isSelected
                ? 'border-primary/30 bg-primary-subtle/70'
                : 'border-transparent hover:bg-navigation-hover',
            )}
          >
            <span
              className={cn(
                'flex size-4 shrink-0 items-center justify-center rounded-full border',
                isSelected
                  ? 'border-primary bg-primary text-white'
                  : 'border-border-strong bg-surface text-transparent',
              )}
              aria-hidden="true"
            >
              <Check className="size-2.5 stroke-[3]" />
            </span>

            <span className="flex min-w-0 flex-1 items-center justify-between gap-2.5">
              <span className="min-w-0">
                <span className="block truncate text-xs font-bold text-text-primary">
                  {period.code}
                </span>
                {subtitle ? (
                  <span className="mt-0.5 block truncate text-[11px] text-text-muted">
                    {subtitle}
                  </span>
                ) : null}
              </span>

              <span
                className={cn(
                  'shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide',
                  meta.badgeClass,
                )}
              >
                {meta.label}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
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

  const yearGroups = useMemo(
    () => groupWorkingAcademicPeriodsByYear(periods),
    [periods],
  );
  const defaultYearKey = useMemo(
    () =>
      resolveDefaultWorkingYearKey(
        yearGroups,
        workingPeriod?.id,
        livePeriod?.id,
      ),
    [yearGroups, workingPeriod?.id, livePeriod?.id],
  );

  const [popoverOpen, setPopoverOpen] = useState(false);
  const [selectedYearKey, setSelectedYearKey] = useState(defaultYearKey);
  const activeYearKey = yearGroups.some((group) => group.key === selectedYearKey)
    ? selectedYearKey
    : defaultYearKey;

  function handleOpenChange(open: boolean) {
    setPopoverOpen(open);
    if (open) {
      setSelectedYearKey(defaultYearKey);
    }
  }

  function handleSelectPeriod(nextPeriodId: string | null) {
    setPopoverOpen(false);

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
    <PopoverPrimitive.Root open={popoverOpen} onOpenChange={handleOpenChange}>
      <PopoverPrimitive.Trigger asChild>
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

          <ChevronDown
            className={cn(
              'size-3.5 shrink-0 opacity-75 transition-transform duration-150',
              popoverOpen && 'rotate-180',
            )}
            aria-hidden="true"
          />
        </button>
      </PopoverPrimitive.Trigger>

      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="end"
          sideOffset={6}
          collisionPadding={12}
          className={cn(
            'z-50 w-[21rem] max-w-[calc(100vw-1.5rem)] rounded-xl border border-border bg-surface p-3 shadow-lg outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out',
            'data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0',
            'data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
          )}
        >
          {yearGroups.length > 1 ? (
            <Tabs value={activeYearKey} onValueChange={setSelectedYearKey}>
              <div>
                <p className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                  Academic Year
                </p>
                <TabsList
                  aria-label="Academic Years"
                  className="flex h-auto w-full flex-wrap justify-start gap-1.5 border-0 bg-transparent p-0"
                >
                  {yearGroups.map((group) => {
                    const hasLive = Boolean(
                      livePeriod &&
                        group.periods.some((period) => period.id === livePeriod.id),
                    );

                    return (
                      <TabsTrigger
                        key={group.key}
                        value={group.key}
                        className="group min-h-8 gap-1.5 rounded-lg border border-border bg-surface-subtle/80 px-3 py-1.5 text-xs font-semibold text-text-secondary data-[state=active]:border-primary data-[state=active]:border-b data-[state=active]:bg-primary data-[state=active]:text-white"
                      >
                        <span>{group.label}</span>
                        {hasLive ? (
                          <span
                            className="size-1.5 rounded-full bg-emerald-600 group-data-[state=active]:bg-emerald-300"
                            aria-hidden="true"
                          />
                        ) : null}
                      </TabsTrigger>
                    );
                  })}
                </TabsList>
              </div>

              {yearGroups.map((group) => (
                <TabsContent
                  key={group.key}
                  value={group.key}
                  className="mt-3 focus-visible:outline-none"
                >
                  <p className="mb-1.5 px-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                    Semester
                  </p>
                  <SemesterOptionList
                    yearLabel={group.label}
                    periods={group.periods}
                    selectedId={workingPeriod?.id ?? null}
                    disabled={isPending}
                    onSelect={(periodId) => handleSelectPeriod(periodId)}
                  />
                </TabsContent>
              ))}
            </Tabs>
          ) : yearGroups[0] ? (
            <div>
              <p className="mb-2 px-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-text-muted">
                {yearGroups[0].label}
              </p>
              <SemesterOptionList
                yearLabel={yearGroups[0].label}
                periods={yearGroups[0].periods}
                selectedId={workingPeriod?.id ?? null}
                disabled={isPending}
                onSelect={(periodId) => handleSelectPeriod(periodId)}
              />
            </div>
          ) : null}

          <div className="my-2.5 h-px bg-border-soft" role="separator" />

          <div className="space-y-1">
            {isNonLiveWorkingPeriod && livePeriod ? (
              <button
                type="button"
                disabled={isPending}
                onClick={() => handleSelectPeriod(livePeriod.id)}
                className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs font-semibold text-emerald-800 transition hover:bg-emerald-50 hover:text-emerald-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border disabled:opacity-60"
              >
                <RotateCcw className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Switch back to Live ({livePeriod.code})</span>
              </button>
            ) : null}

            <Link
              href="/timetable/academic-periods"
              onClick={() => setPopoverOpen(false)}
              className="flex min-h-9 w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-text-secondary transition hover:bg-navigation-hover hover:text-text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus-border"
            >
              <CalendarRange className="size-3.5 shrink-0" aria-hidden="true" />
              <span>Manage academic periods</span>
            </Link>
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
