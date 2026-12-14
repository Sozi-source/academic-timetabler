import { CheckCircle2 } from 'lucide-react';

import { PeriodMismatchNotice } from '@/components/layout/period-mismatch-notice';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/page-header';
import { Select } from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getWorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-queries';
import {
  resetTrainerAvailabilityAction,
  saveTrainerAvailabilityAction,
} from '@/features/trainers/availability-actions';
import {
  carryForwardTimetableSetupAction,
  initializeStandardCalendarAction,
} from '@/features/timetable-calendar/actions';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

type TrainerItem = {
  id: string;
  full_name: string;
  employment_type: string;
  availability_mode: 'generally_available' | 'selected_slots_only';
};

type DayItem = {
  id: string;
  day_of_week: string;
};

type SlotItem = {
  id: string;
  name: string;
  starts_at: string;
  ends_at: string;
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{
    trainer?: string;
    period?: string;
    saved?: string;
    mode?: string;
    returnTo?: string;
  }>;
}) {
  const db = await createClient();
  const params = await searchParams;

  const [{ data: trainers }, workingContext] = await Promise.all([
    db
      .from('trainers')
      .select('id,full_name,employment_type,availability_mode')
      .eq('is_active', true)
      .order('full_name'),
    getWorkingAcademicPeriodContext(),
  ]);

  const trainerList = (trainers ?? []) as TrainerItem[];
  const trainerId = params.trainer ?? trainerList[0]?.id ?? '';
  const trainer = trainerList.find((item) => item.id === trainerId) ?? null;

  const selectedPeriod = workingContext.workingPeriod;
  const periodId = selectedPeriod && !workingContext.isReadOnlyPeriod ? selectedPeriod.id : '';
  const requestedMismatchPeriod =
    params.period && selectedPeriod && params.period !== selectedPeriod.id
      ? (workingContext.periods.find((item) => item.id === params.period) ?? null)
      : null;

  const empty = Promise.resolve({ data: [] });
  const [{ data: days }, { data: slots }, { data: saved }] = await Promise.all([
    periodId
      ? db
          .from('working_days')
          .select('id,day_of_week')
          .eq('academic_period_id', periodId)
          .eq('is_enabled', true)
          .order('sequence_number')
      : empty,
    periodId
      ? db
          .from('time_slots')
          .select('id,name,starts_at,ends_at')
          .eq('academic_period_id', periodId)
          .eq('is_enabled', true)
          .eq('slot_type', 'teaching')
          .order('sequence_number')
      : empty,
    trainerId && periodId
      ? db
          .from('trainer_availability')
          .select('working_day_id,time_slot_id')
          .eq('trainer_id', trainerId)
          .eq('academic_period_id', periodId)
      : empty,
  ]);

  const dayList = (days ?? []) as DayItem[];
  const slotList = (slots ?? []) as SlotItem[];
  const selected = new Set(
    (saved ?? []).map(
      (item) => `${item.working_day_id}:${item.time_slot_id}`,
    ),
  );
  const usesStandardWeek = trainer?.availability_mode === 'generally_available';
  const calendarReady = Boolean(dayList.length && slotList.length);

  return (
    <div className="space-y-4">
      <PageHeader
        eyebrow="Trainers"
        title="Trainer Availability"
        backHref="/timetable/trainers"
        backLabel="Trainers"
        context={
          selectedPeriod ? (
            <span title={selectedPeriod.name}>
              <Badge variant="neutral">
                {selectedPeriod.code}
              </Badge>
            </span>
          ) : undefined
        }
      />

      {requestedMismatchPeriod && selectedPeriod ? (
        <PeriodMismatchNotice
          requestedPeriod={requestedMismatchPeriod}
          workingPeriod={selectedPeriod}
        />
      ) : null}

      {params.saved === '1' ? (
        <div className="flex items-center gap-2 rounded-xl border border-success-border bg-success-surface px-3 py-2.5 text-xs font-semibold text-success xl:text-sm">
          <CheckCircle2 className="size-4" aria-hidden="true" />
          Availability saved.
        </div>
      ) : null}

      <Card className="p-3 xl:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <form
          method="get"
          className="grid flex-1 gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end"
        >
          <label className="text-xs font-semibold text-text-primary xl:text-sm">
            Trainer
            <Select
              name="trainer"
              defaultValue={trainerId}
              className="mt-1.5"
            >
              {trainerList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.full_name}
                </option>
              ))}
            </Select>
          </label>

          <Button type="submit" variant="outline">
            Load trainer
          </Button>
        </form>
        {selectedPeriod ? (
          <div className="text-xs text-text-muted">
            Working semester:{' '}
            <span className="font-semibold text-text-primary">
              {selectedPeriod.code} — {selectedPeriod.name}
            </span>
          </div>
        ) : null}
        {periodId && workingContext.periods.some((item) => item.id !== periodId && item.status === 'active') ? (
          <form action={carryForwardTimetableSetupAction} className="flex flex-wrap items-end gap-2">
            <input type="hidden" name="targetAcademicPeriodId" value={periodId} />
            <input
              type="hidden"
              name="returnTo"
              value={`/timetable/trainers/availability?trainer=${encodeURIComponent(trainerId)}&period=${encodeURIComponent(periodId)}`}
            />
            <input
              type="hidden"
              name="sourceAcademicPeriodId"
              value={workingContext.periods.find((item) => item.id !== periodId && item.status === 'active')?.id ?? ''}
            />
            <Button type="submit" variant="outline" size="sm">
              Copy from active period
            </Button>
          </form>
        ) : null}
        </div>
      </Card>

      {workingContext.isReadOnlyPeriod && selectedPeriod ? (
        <Card className="p-6 text-center">
          <p className="text-sm font-semibold text-text-primary">
            {selectedPeriod.code} is closed
          </p>
          <p className="mt-1 text-xs text-text-muted">
            Trainer availability cannot be modified for archived semesters. Switch to an Active or Planned semester in the top bar.
          </p>
        </Card>
      ) : !calendarReady ? (
        <Card className="border-warning-border bg-warning-surface p-4">
          <form action={initializeStandardCalendarAction}>
            <input type="hidden" name="academicPeriodId" value={periodId} />
            <p className="text-sm font-semibold text-text-primary">
              Teaching calendar is not ready.
            </p>
            <Button type="submit" className="mt-3">
              Initialize calendar
            </Button>
          </form>
        </Card>
      ) : (
        <Card className="p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-text-primary xl:text-base">
                {trainer?.full_name ?? 'Trainer'}
              </h2>
              <p className="mt-0.5 text-[11px] text-text-muted xl:text-xs">
                {usesStandardWeek
                  ? 'Standard week - all teaching sessions available'
                  : 'Custom availability - unchecked sessions are unavailable'}
              </p>
            </div>

            {!usesStandardWeek ? (
              <form action={resetTrainerAvailabilityAction}>
                <input type="hidden" name="trainerId" value={trainerId} />
                <input type="hidden" name="academicPeriodId" value={periodId} />
                <Button type="submit" variant="outline" size="sm">
                  Use standard week
                </Button>
              </form>
            ) : null}
          </div>

          <form action={saveTrainerAvailabilityAction}>
            <input type="hidden" name="trainerId" value={trainerId} />
            <input type="hidden" name="academicPeriodId" value={periodId} />
            <input type="hidden" name="returnTo" value={params.returnTo ?? ''} />

            <TableContainer label="Trainer availability matrix">
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead>Day</TableHead>
                    {slotList.map((slot) => (
                      <TableHead
                        key={slot.id}
                        className="text-center"
                      >
                        <span>{slot.name}</span>{' '}
                        <span className="font-normal text-text-muted">
                          ({slot.starts_at.slice(0, 5)}–{slot.ends_at.slice(0, 5)})
                        </span>
                      </TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dayList.map((day) => (
                    <TableRow key={day.id}>
                      <TableHead scope="row" className="text-left capitalize text-text-primary">
                        {day.day_of_week}
                      </TableHead>
                      {slotList.map((slot) => {
                        const value = `${day.id}:${slot.id}`;
                        const checked = usesStandardWeek || selected.has(value);

                        return (
                          <TableCell key={slot.id} className="text-center">
                            <label className="inline-flex cursor-pointer items-center justify-center">
                              <input
                                type="checkbox"
                                name="availableSlot"
                                value={value}
                                defaultChecked={checked}
                                className="size-4 rounded border-border-strong"
                              />
                              <span className="sr-only">
                                {day.day_of_week} {slot.name} available
                              </span>
                            </label>
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>

            <div className="mt-3 flex justify-end">
              <Button type="submit">Save availability</Button>
            </div>
          </form>
        </Card>
      )}
    </div>
  );
}
