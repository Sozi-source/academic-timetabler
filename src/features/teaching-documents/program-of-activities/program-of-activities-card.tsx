'use client';

import { CalendarDays, Copy, Edit3, Plus, Save, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import type { WorkingAcademicPeriodSummary } from '@/features/academic-periods/working-period-types';

import {
  copySemesterProgramActivitiesAction,
  saveSemesterProgramActivitiesAction,
} from './actions';
import type { SemesterActivityType, SemesterProgramActivity } from './types';

const ACTIVITY_TYPE_OPTIONS: ReadonlyArray<{
  value: SemesterActivityType;
  label: string;
}> = [
  { value: 'orientation', label: 'Orientation' },
  { value: 'instruction', label: 'Instruction' },
  { value: 'cat', label: 'CAT / RAT' },
  { value: 'revision', label: 'Revision' },
  { value: 'exam', label: 'Final Exam' },
  { value: 'remedial', label: 'Remedial' },
  { value: 'other', label: 'Other' },
];

function activityTypeLabel(type: SemesterActivityType): string {
  return (
    ACTIVITY_TYPE_OPTIONS.find((item) => item.value === type)?.label ?? type
  );
}

interface ProgramOfActivitiesCardProps {
  academicPeriodId: string | null;
  academicPeriodCode: string | null;
  academicPeriodName: string | null;
  source: 'period' | 'default';
  activities: SemesterProgramActivity[];
  otherPeriods: WorkingAcademicPeriodSummary[];
  isReadOnly?: boolean;
}

export function ProgramOfActivitiesCard({
  academicPeriodId,
  academicPeriodCode,
  academicPeriodName,
  source,
  activities,
  otherPeriods,
  isReadOnly = false,
}: ProgramOfActivitiesCardProps) {
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [draftRows, setDraftRows] = useState<SemesterProgramActivity[]>(activities);
  const [copySourceId, setCopySourceId] = useState(otherPeriods[0]?.id ?? '');
  const [isPending, startTransition] = useTransition();

  function openEditor() {
    setDraftRows(
      activities.map((item) => ({
        ...item,
      })),
    );
    setDrawerOpen(true);
  }

  function updateRow(
    index: number,
    patch: Partial<SemesterProgramActivity>,
  ) {
    setDraftRows((current) =>
      current.map((row, idx) => (idx === index ? { ...row, ...patch } : row)),
    );
  }

  function addRow() {
    const usedWeeks = new Set(draftRows.map((item) => item.weekNumber));
    let nextWeek = 1;
    while (usedWeeks.has(nextWeek) && nextWeek < 20) {
      nextWeek += 1;
    }

    setDraftRows((current) => [
      ...current,
      {
        academicPeriodId,
        weekNumber: nextWeek,
        activityType: 'other',
        title: 'Semester Activity',
        description: '',
        isTeachingWeek: true,
        learningOutcomes: '',
        learningActivities: '',
        assessmentRemarks: '',
      },
    ]);
  }

  function removeRow(index: number) {
    setDraftRows((current) => current.filter((_, idx) => idx !== index));
  }

  function handleSave() {
    if (!academicPeriodId || isReadOnly) return;

    const cleaned = draftRows
      .filter((row) => row.title.trim().length > 0)
      .sort((a, b) => a.weekNumber - b.weekNumber);

    if (cleaned.length === 0) {
      toast.error('Keep at least one activity with a title.');
      return;
    }

    startTransition(async () => {
      const result = await saveSemesterProgramActivitiesAction(
        cleaned,
        academicPeriodId,
      );
      if (!result.ok) {
        toast.error(result.error ?? 'Unable to save activities.');
        return;
      }
      toast.success(
        `Saved ${result.count} activities for ${academicPeriodCode ?? 'semester'}.`,
      );
      setDrawerOpen(false);
      router.refresh();
    });
  }

  function handleCopyFromPeriod() {
    if (!academicPeriodId || !copySourceId || isReadOnly) return;

    startTransition(async () => {
      const result = await copySemesterProgramActivitiesAction(
        copySourceId,
        academicPeriodId,
      );
      if (!result.ok) {
        toast.error(result.error ?? 'Unable to copy activities.');
        return;
      }
      toast.success(
        `Copied ${result.count} activities into ${academicPeriodCode ?? 'semester'}.`,
      );
      router.refresh();
    });
  }

  return (
    <Card className="p-4 bg-surface border-border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-lg bg-primary/10 p-1 text-primary">
            <CalendarDays className="size-3.5" aria-hidden="true" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xs font-bold text-text-primary">
                Semester Program of Activities
              </h3>
              {academicPeriodCode ? (
                <Badge variant={source === 'period' ? 'success' : 'neutral'}>
                  {academicPeriodCode} · {source === 'period' ? 'Dedicated' : 'Inherited default'}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 text-[11px] text-text-muted">
              {academicPeriodName
                ? `Drives Course Outlines, Schemes of Work, and Records of Work in ${academicPeriodName}.`
                : 'Select a Working Semester to customize activities.'}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {academicPeriodId && otherPeriods.length > 0 && !isReadOnly ? (
            <div className="flex items-center gap-1.5">
              <select
                aria-label="Source semester to copy activities from"
                value={copySourceId}
                onChange={(event) => setCopySourceId(event.target.value)}
                disabled={isPending}
                className="h-8 rounded-lg border border-border bg-white px-2 text-xs text-text-primary"
              >
                {otherPeriods.map((period) => (
                  <option key={period.id} value={period.id}>
                    From {period.code}
                  </option>
                ))}
              </select>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending || !copySourceId}
                onClick={handleCopyFromPeriod}
                leadingIcon={<Copy className="size-3" aria-hidden="true" />}
              >
                Copy
              </Button>
            </div>
          ) : null}

          <Drawer open={drawerOpen} onOpenChange={setDrawerOpen}>
            <DrawerTrigger asChild>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!academicPeriodId || isReadOnly}
                onClick={openEditor}
                leadingIcon={<Edit3 className="size-3" aria-hidden="true" />}
              >
                Edit activities
              </Button>
            </DrawerTrigger>

            <DrawerContent>
              <DrawerHeader>
                <DrawerTitle>
                  Program of Activities · {academicPeriodCode ?? 'Semester'}
                </DrawerTitle>
              </DrawerHeader>

              <DrawerBody className="space-y-4">
                <p className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text-secondary">
                  Changes here apply exclusively to{' '}
                  <span className="font-bold text-text-primary">
                    {academicPeriodCode} ({academicPeriodName})
                  </span>{' '}
                  and automatically feed into its Course Outlines and Schemes of Work.
                </p>

                <div className="space-y-3">
                  {draftRows.map((row, index) => (
                    <div
                      key={`${row.id ?? 'new'}-${index}`}
                      className="space-y-2.5 rounded-xl border border-border bg-surface-subtle/50 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          <label className="text-[11px] font-semibold text-text-muted">
                            Week
                            <select
                              value={row.weekNumber}
                              onChange={(event) =>
                                updateRow(index, {
                                  weekNumber: Number(event.target.value),
                                })
                              }
                              className="ml-1.5 h-8 rounded-lg border border-border bg-white px-2 text-xs font-semibold text-text-primary"
                            >
                              {Array.from({ length: 20 }, (_, i) => i + 1).map(
                                (week) => (
                                  <option key={week} value={week}>
                                    W{week}
                                  </option>
                                ),
                              )}
                            </select>
                          </label>

                          <label className="text-[11px] font-semibold text-text-muted">
                            Type
                            <select
                              value={row.activityType}
                              onChange={(event) =>
                                updateRow(index, {
                                  activityType: event.target
                                    .value as SemesterActivityType,
                                })
                              }
                              className="ml-1.5 h-8 rounded-lg border border-border bg-white px-2 text-xs font-semibold text-text-primary"
                            >
                              {ACTIVITY_TYPE_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <label className="inline-flex items-center gap-1.5 text-[11px] font-medium text-text-secondary">
                            <input
                              type="checkbox"
                              checked={row.isTeachingWeek}
                              onChange={(event) =>
                                updateRow(index, {
                                  isTeachingWeek: event.target.checked,
                                })
                              }
                              className="size-3.5 rounded border-border-strong"
                            />
                            Teaching week
                          </label>
                        </div>

                        <button
                          type="button"
                          onClick={() => removeRow(index)}
                          aria-label={`Remove week ${row.weekNumber} activity`}
                          className="rounded-md p-1 text-text-muted hover:bg-danger-surface hover:text-danger"
                        >
                          <Trash2 className="size-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <input
                        type="text"
                        value={row.title}
                        onChange={(event) =>
                          updateRow(index, { title: event.target.value })
                        }
                        placeholder="Activity title"
                        className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs font-semibold text-text-primary"
                      />

                      <input
                        type="text"
                        value={row.assessmentRemarks ?? ''}
                        onChange={(event) =>
                          updateRow(index, {
                            assessmentRemarks: event.target.value,
                          })
                        }
                        placeholder="Assessment / scheme remarks"
                        className="w-full rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs text-text-primary"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addRow}
                    disabled={isPending}
                    leadingIcon={<Plus className="size-3.5" aria-hidden="true" />}
                  >
                    Add week activity
                  </Button>

                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setDrawerOpen(false)}
                      disabled={isPending}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      disabled={isPending}
                      onClick={handleSave}
                      leadingIcon={<Save className="size-3.5" aria-hidden="true" />}
                    >
                      {isPending ? 'Saving…' : 'Save activities'}
                    </Button>
                  </div>
                </div>
              </DrawerBody>
            </DrawerContent>
          </Drawer>
        </div>
      </div>

      <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface-subtle/40">
        {activities
          .slice()
          .sort((a, b) => a.weekNumber - b.weekNumber)
          .map((item, idx) => (
            <div
              key={`${item.id ?? item.weekNumber}-${idx}`}
              className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2">
                <Badge variant="neutral">Week {item.weekNumber}</Badge>
                <Badge
                  variant={
                    item.activityType === 'exam'
                      ? 'danger'
                      : item.activityType === 'cat'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {activityTypeLabel(item.activityType)}
                </Badge>
                <span className="truncate font-semibold text-text-primary">
                  {item.title}
                </span>
              </div>
              {item.assessmentRemarks ? (
                <span className="truncate text-[11px] text-text-muted">
                  {item.assessmentRemarks}
                </span>
              ) : null}
            </div>
          ))}
      </div>
    </Card>
  );
}
