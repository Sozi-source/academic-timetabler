'use client';

import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  GraduationCap,
  History,
  LoaderCircle,
} from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState, useTransition } from 'react';
import { toast } from 'sonner';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { MetricCard } from '@/components/ui/metric-card';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils/cn';

import {
  confirmRolloverCompleteAction,
  confirmRolloverPlaceOnAttachmentAction,
  confirmRolloverResumeDeferredAction,
  confirmRolloverReturnFromAttachmentAction,
  confirmRolloverReturnKeepStageAction,
} from './rollover-actions';
import type { RolloverCandidate } from './rollover-classification';

interface RolloverWorkspaceProps {
  targetPeriodId?: string | null;
  activePeriodName: string | null;
  activePeriodCode: string | null;
  periodStatus?: string | null;
  finalAttachmentCandidates: RolloverCandidate[];
  returningAttachmentCandidates: RolloverCandidate[];
  expiredCohortInClassCandidates: RolloverCandidate[];
  deferredReviewCandidates: RolloverCandidate[];
}

type ConfirmActionKind =
  | 'complete_final'
  | 'return_attachment'
  | 'return_attachment_keep_stage'
  | 'complete_expired_in_class'
  | 'attach_expired_in_class'
  | 'resume_deferred';

interface PendingConfirmation {
  kind: ConfirmActionKind;
  title: string;
  description: string;
  confirmLabel: string;
  studentIds: string[];
  defaultNote: string;
}

function CandidateGroupCard({
  title,
  description,
  icon: Icon,
  badgeLabel,
  badgeVariant,
  candidates,
  selectedIds,
  onToggle,
  onToggleAll,
  emptyText,
  actions,
  cohortFilter,
}: {
  title: string;
  description: string;
  icon: typeof GraduationCap;
  badgeLabel: string;
  badgeVariant: 'success' | 'info' | 'warning' | 'primary' | 'neutral';
  candidates: RolloverCandidate[];
  selectedIds: Set<string>;
  onToggle: (id: string) => void;
  onToggleAll: (ids: string[], checkAll: boolean) => void;
  emptyText: string;
  actions: React.ReactNode;
  cohortFilter: string;
}) {
  const visible = useMemo(
    () =>
      cohortFilter
        ? candidates.filter((c) => (c.cohortId ?? '') === cohortFilter)
        : candidates,
    [candidates, cohortFilter],
  );

  const visibleIds = visible.map((c) => c.studentId);
  const allChecked = visible.length > 0 && visible.every((c) => selectedIds.has(c.studentId));
  const someChecked = !allChecked && visible.some((c) => selectedIds.has(c.studentId));
  const selectedInVisible = visible.filter((c) => selectedIds.has(c.studentId)).length;

  return (
    <Card className="overflow-hidden p-0">
      <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-surface-subtle text-primary">
            <Icon className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-text-primary">{title}</h2>
              <Badge variant={badgeVariant}>{badgeLabel}</Badge>
            </div>
            <p className="mt-0.5 text-xs text-text-muted">{description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {visible.length > 0 ? (
            <span className="text-xs font-medium text-text-muted">
              {selectedInVisible}/{visible.length} selected
            </span>
          ) : null}
          {actions}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="flex items-center gap-2 px-5 py-6 text-xs text-text-muted">
          <CheckCircle2 className="size-4 text-success shrink-0" />
          <span>{emptyText}</span>
        </div>
      ) : (
        <div>
          <div className="grid grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-3 border-b border-border/60 bg-surface-subtle/60 px-4 h-8 sm:grid-cols-[28px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)] sm:px-5">
            <div className="flex items-center justify-center">
              <Checkbox
                checked={allChecked ? true : someChecked ? 'indeterminate' : false}
                onCheckedChange={() => onToggleAll(visibleIds, !allChecked)}
                aria-label={`Select all in ${title}`}
                className="size-4"
              />
            </div>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
              Student
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted">
              Cohort
            </span>
            <span className="hidden text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted sm:block">
              Stage
            </span>
            <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-text-muted text-right sm:text-left">
              Notes
            </span>
          </div>

          <div className="divide-y divide-border/50">
            {visible.map((c) => {
              const checked = selectedIds.has(c.studentId);
              return (
                <div
                  key={c.studentId}
                  onClick={() => onToggle(c.studentId)}
                  className={cn(
                    'grid grid-cols-[28px_minmax(0,1.4fr)_minmax(0,1fr)_auto] items-center gap-3 px-4 py-2.5 text-xs transition cursor-pointer sm:grid-cols-[28px_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,0.9fr)] sm:px-5',
                    checked ? 'bg-primary/[0.04]' : 'hover:bg-surface-subtle/50',
                  )}
                >
                  <div
                    className="flex items-center justify-center"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => onToggle(c.studentId)}
                      aria-label={`Select ${c.fullName}`}
                      className="size-4"
                    />
                  </div>

                  <div className="min-w-0">
                    <Link
                      href={`/students/registry/${c.studentId}`}
                      onClick={(e) => e.stopPropagation()}
                      className="block truncate font-semibold text-text-primary hover:text-primary"
                    >
                      {c.fullName}
                    </Link>
                    <p className="truncate font-mono text-[10.5px] text-text-muted">
                      {c.admissionNumber}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <p className="truncate font-medium text-text-secondary">{c.cohortName}</p>
                    <p className="truncate text-[10.5px] text-text-muted">{c.programmeCode}</p>
                  </div>

                  <div className="hidden min-w-0 sm:block">
                    <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-[11px] font-semibold text-text-secondary">
                      {c.currentStageCode ?? '—'}
                      {c.nextStageCode ? (
                        <>
                          <ArrowRight className="size-2.5" />
                          <span className="text-primary">{c.nextStageCode}</span>
                        </>
                      ) : null}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-1 sm:justify-start">
                    <span className="text-[11px] text-text-muted">{c.reasonLabel}</span>
                    {c.offScheduleAttachment ? (
                      <Badge variant="warning" className="text-[10px]">
                        Off-schedule stage
                      </Badge>
                    ) : null}
                    {c.referredUnitCount > 0 ? (
                      <Badge variant="warning" className="text-[10px]">
                        {c.referredUnitCount} referred
                      </Badge>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Card>
  );
}

export function RolloverWorkspace({
  targetPeriodId = null,
  activePeriodName,
  activePeriodCode,
  periodStatus = null,
  finalAttachmentCandidates,
  returningAttachmentCandidates,
  expiredCohortInClassCandidates,
  deferredReviewCandidates,
}: RolloverWorkspaceProps) {
  const isReadOnly = periodStatus === 'archived';
  const router = useRouter();
  const [cohortFilter, setCohortFilter] = useState('');
  const [pending, setPending] = useState<PendingConfirmation | null>(null);
  const [note, setNote] = useState('');
  const [isSaving, startTransition] = useTransition();

  const [finalSelected, setFinalSelected] = useState<Set<string>>(
    () =>
      new Set(
        finalAttachmentCandidates
          .filter((c) => c.defaultSelected)
          .map((c) => c.studentId),
      ),
  );
  const [returningSelected, setReturningSelected] = useState<Set<string>>(
    () =>
      new Set(
        returningAttachmentCandidates
          .filter((c) => c.defaultSelected)
          .map((c) => c.studentId),
      ),
  );
  const [expiredSelected, setExpiredSelected] = useState<Set<string>>(
    () => new Set(),
  );
  const [deferredSelected, setDeferredSelected] = useState<Set<string>>(
    () => new Set(),
  );

  const cohortOptions = useMemo(() => {
    const map = new Map<string, { id: string; name: string; count: number }>();
    const all = [
      ...finalAttachmentCandidates,
      ...returningAttachmentCandidates,
      ...expiredCohortInClassCandidates,
      ...deferredReviewCandidates,
    ];
    for (const c of all) {
      if (!c.cohortId) continue;
      const existing = map.get(c.cohortId);
      if (existing) existing.count += 1;
      else map.set(c.cohortId, { id: c.cohortId, name: c.cohortName, count: 1 });
    }
    return [...map.values()].sort((a, b) => a.name.localeCompare(b.name));
  }, [
    finalAttachmentCandidates,
    returningAttachmentCandidates,
    expiredCohortInClassCandidates,
    deferredReviewCandidates,
  ]);

  function toggleInSet(
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    id: string,
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAllInSet(
    setter: React.Dispatch<React.SetStateAction<Set<string>>>,
    ids: string[],
    checkAll: boolean,
  ) {
    setter((prev) => {
      const next = new Set(prev);
      if (checkAll) {
        for (const id of ids) next.add(id);
      } else {
        for (const id of ids) next.delete(id);
      }
      return next;
    });
  }

  function visibleSelectedIds(candidates: RolloverCandidate[], selected: Set<string>) {
    return candidates
      .filter((c) => (!cohortFilter || (c.cohortId ?? '') === cohortFilter) && selected.has(c.studentId))
      .map((c) => c.studentId);
  }

  function openConfirm(config: PendingConfirmation) {
    if (config.studentIds.length === 0) return;
    setNote(config.defaultNote);
    setPending(config);
  }

  function executeConfirm() {
    if (!pending) return;
    const { kind, studentIds } = pending;
    const cleanNote = note.trim() || undefined;

    startTransition(async () => {
      let result: { success: boolean; message: string };
      switch (kind) {
        case 'complete_final':
        case 'complete_expired_in_class':
          result = await confirmRolloverCompleteAction({
            studentIds,
            note: cleanNote,
            academicPeriodId: targetPeriodId,
          });
          break;
        case 'return_attachment':
          result = await confirmRolloverReturnFromAttachmentAction({
            studentIds,
            note: cleanNote,
            academicPeriodId: targetPeriodId,
          });
          break;
        case 'return_attachment_keep_stage':
          result = await confirmRolloverReturnKeepStageAction({
            studentIds,
            note: cleanNote,
            academicPeriodId: targetPeriodId,
          });
          break;
        case 'attach_expired_in_class':
          result = await confirmRolloverPlaceOnAttachmentAction({
            studentIds,
            note: cleanNote,
            academicPeriodId: targetPeriodId,
          });
          break;
        case 'resume_deferred':
          result = await confirmRolloverResumeDeferredAction({
            studentIds,
            note: cleanNote,
            academicPeriodId: targetPeriodId,
          });
          break;
      }

      if (result.success) {
        toast.success(result.message);
        const removed = new Set(studentIds);
        if (kind === 'complete_final') {
          setFinalSelected((prev) => new Set([...prev].filter((id) => !removed.has(id))));
        } else if (kind === 'return_attachment' || kind === 'return_attachment_keep_stage') {
          setReturningSelected((prev) => new Set([...prev].filter((id) => !removed.has(id))));
        } else if (kind === 'complete_expired_in_class' || kind === 'attach_expired_in_class') {
          setExpiredSelected((prev) => new Set([...prev].filter((id) => !removed.has(id))));
        } else if (kind === 'resume_deferred') {
          setDeferredSelected((prev) => new Set([...prev].filter((id) => !removed.has(id))));
        }
        setPending(null);
        setNote('');
        router.refresh();
      } else {
        toast.error(result.message);
      }
    });
  }

  const finalVisibleSelected = visibleSelectedIds(finalAttachmentCandidates, finalSelected);
  const returningVisibleSelected = visibleSelectedIds(
    returningAttachmentCandidates,
    returningSelected,
  );
  const expiredVisibleSelected = visibleSelectedIds(
    expiredCohortInClassCandidates,
    expiredSelected,
  );
  const deferredVisibleSelected = visibleSelectedIds(
    deferredReviewCandidates,
    deferredSelected,
  );

  const periodLabel = activePeriodName || activePeriodCode || 'Current period';

  return (
    <div className="space-y-4">
      {activePeriodCode && periodStatus === 'planned' ? (
        <div className="rounded-xl border border-blue-500/25 bg-blue-50 px-3.5 py-2 text-xs text-blue-950">
          Reviewing rollover for <span className="font-bold">{activePeriodCode} (Planned)</span> — confirmations write only to {activePeriodCode}’s semester snapshot and will not alter live attendance or the active semester until {activePeriodCode} is activated.
        </div>
      ) : null}
      {activePeriodCode && isReadOnly ? (
        <div className="rounded-xl border border-border bg-surface-subtle px-3.5 py-2 text-xs text-text-secondary">
          Viewing historical period <span className="font-bold">{activePeriodCode}</span> (read-only).
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        <MetricCard
          label="Final attachment"
          value={String(finalAttachmentCandidates.length)}
          description="Ready for Completed"
          icon={GraduationCap}
        />
        <MetricCard
          label="Returning from attach."
          value={String(returningAttachmentCandidates.length)}
          description="Return + next stage"
          icon={Briefcase}
        />
        <MetricCard
          label="Ended-cohort in class"
          value={String(expiredCohortInClassCandidates.length)}
          description="Needs manual review"
          icon={AlertTriangle}
        />
        <MetricCard
          label="Deferred due back"
          value={String(deferredReviewCandidates.length)}
          description="Review resumption"
          icon={History}
        />
      </div>

      {cohortOptions.length > 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-text-muted">
            Students with referred/failed units or off-schedule attachment stages are unchecked by default so you can review exceptions safely.
          </p>
          <select
            value={cohortFilter}
            onChange={(e) => setCohortFilter(e.target.value)}
            aria-label="Filter rollover review by cohort"
            className="h-9 min-w-[200px] rounded-lg border border-border bg-surface px-3 text-xs font-medium text-text-primary outline-none transition focus:border-primary focus:ring-1 focus:ring-primary/30"
          >
            <option value="">All cohorts</option>
            {cohortOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} — {c.count}
              </option>
            ))}
          </select>
        </div>
      ) : null}

      {/* Section 1: Final attachment -> Completed */}
      <CandidateGroupCard
        title="Final attachment → Mark Completed"
        description="Active students on attachment who are on their programme’s final stage or belong to a completed/ended cohort."
        icon={GraduationCap}
        badgeLabel={`${finalAttachmentCandidates.length} candidate${finalAttachmentCandidates.length === 1 ? '' : 's'}`}
        badgeVariant={finalAttachmentCandidates.length > 0 ? 'primary' : 'neutral'}
        candidates={finalAttachmentCandidates}
        selectedIds={finalSelected}
        onToggle={(id) => toggleInSet(setFinalSelected, id)}
        onToggleAll={(ids, checkAll) => toggleAllInSet(setFinalSelected, ids, checkAll)}
        emptyText="No students on final attachment are pending completion."
        cohortFilter={cohortFilter}
        actions={
          <Button
            type="button"
            size="sm"
            disabled={isReadOnly || finalVisibleSelected.length === 0 || isSaving}
            onClick={() =>
              openConfirm({
                kind: 'complete_final',
                title: `Mark ${finalVisibleSelected.length} student${finalVisibleSelected.length === 1 ? '' : 's'} as Completed?`,
                description:
                  'Selected students will move to Completed (Awaiting graduation) and be excluded from active-semester attendance and marksheets. Historical records are retained.',
                confirmLabel: 'Confirm Completed',
                studentIds: finalVisibleSelected,
                defaultNote: `Completed final attachment (${periodLabel} rollover review)`,
              })
            }
          >
            Mark Completed ({finalVisibleSelected.length})
          </Button>
        }
      />

      {/* Section 2: Intermediate attachment -> Return to In Class + Next Stage */}
      <CandidateGroupCard
        title="Returning from attachment → In Class (+ Next Stage)"
        description="Active students on an intermediate attachment who can return to class and advance to their next active stage."
        icon={Briefcase}
        badgeLabel={`${returningAttachmentCandidates.length} candidate${returningAttachmentCandidates.length === 1 ? '' : 's'}`}
        badgeVariant={returningAttachmentCandidates.length > 0 ? 'info' : 'neutral'}
        candidates={returningAttachmentCandidates}
        selectedIds={returningSelected}
        onToggle={(id) => toggleInSet(setReturningSelected, id)}
        onToggleAll={(ids, checkAll) => toggleAllInSet(setReturningSelected, ids, checkAll)}
        emptyText="No intermediate-stage students are currently on attachment."
        cohortFilter={cohortFilter}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isReadOnly || returningVisibleSelected.length === 0 || isSaving}
              onClick={() =>
                openConfirm({
                  kind: 'return_attachment_keep_stage',
                  title: `Return ${returningVisibleSelected.length} student${returningVisibleSelected.length === 1 ? '' : 's'} to In Class (keep stage)?`,
                  description:
                    'Selected students will switch from On Attachment back to In Class without changing their current stage — ideal for students who took a missed attachment while on a higher stage.',
                  confirmLabel: 'Return (keep stage)',
                  studentIds: returningVisibleSelected,
                  defaultNote: `Returned from attachment keeping current stage (${periodLabel} rollover review)`,
                })
              }
            >
              Keep stage ({returningVisibleSelected.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isReadOnly || returningVisibleSelected.length === 0 || isSaving}
              onClick={() =>
                openConfirm({
                  kind: 'return_attachment',
                  title: `Return ${returningVisibleSelected.length} student${returningVisibleSelected.length === 1 ? '' : 's'} to In Class (+ Next Stage)?`,
                  description:
                    'Selected students will switch from On Attachment back to In Class and automatically advance to their next active programme stage when available.',
                  confirmLabel: 'Return & advance',
                  studentIds: returningVisibleSelected,
                  defaultNote: `Returned from attachment (${periodLabel} rollover review)`,
                })
              }
            >
              Return &amp; advance ({returningVisibleSelected.length})
            </Button>
          </div>
        }
      />

      {/* Section 3: In-class students inside ended cohorts */}
      <CandidateGroupCard
        title="Active students in ended cohorts"
        description="Students still marked In Class whose cohort has completed or passed its expected completion date. Unchecked by default — review before changing status."
        icon={AlertTriangle}
        badgeLabel={`${expiredCohortInClassCandidates.length} to review`}
        badgeVariant={expiredCohortInClassCandidates.length > 0 ? 'warning' : 'neutral'}
        candidates={expiredCohortInClassCandidates}
        selectedIds={expiredSelected}
        onToggle={(id) => toggleInSet(setExpiredSelected, id)}
        onToggleAll={(ids, checkAll) => toggleAllInSet(setExpiredSelected, ids, checkAll)}
        emptyText="No active in-class students belong to ended cohorts."
        cohortFilter={cohortFilter}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isReadOnly || expiredVisibleSelected.length === 0 || isSaving}
              onClick={() =>
                openConfirm({
                  kind: 'attach_expired_in_class',
                  title: `Place ${expiredVisibleSelected.length} student${expiredVisibleSelected.length === 1 ? '' : 's'} On Attachment?`,
                  description:
                    'Selected students remain Active and move to the Attachment academic phase.',
                  confirmLabel: 'Place On Attachment',
                  studentIds: expiredVisibleSelected,
                  defaultNote: `Moved to attachment (${periodLabel} rollover review)`,
                })
              }
            >
              On Attachment ({expiredVisibleSelected.length})
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={isReadOnly || expiredVisibleSelected.length === 0 || isSaving}
              onClick={() =>
                openConfirm({
                  kind: 'complete_expired_in_class',
                  title: `Mark ${expiredVisibleSelected.length} student${expiredVisibleSelected.length === 1 ? '' : 's'} Completed?`,
                  description:
                    'Selected students will be marked Completed (Awaiting graduation) and removed from active-semester rosters.',
                  confirmLabel: 'Confirm Completed',
                  studentIds: expiredVisibleSelected,
                  defaultNote: `Completed cohort (${periodLabel} rollover review)`,
                })
              }
            >
              Mark Completed ({expiredVisibleSelected.length})
            </Button>
          </div>
        }
      />

      {/* Section 4: Deferred students due to resume */}
      <CandidateGroupCard
        title="Deferred students due to resume"
        description="Deferred students whose expected resumption date falls on or before the end of the active period. Unchecked by default."
        icon={History}
        badgeLabel={`${deferredReviewCandidates.length} to review`}
        badgeVariant={deferredReviewCandidates.length > 0 ? 'warning' : 'neutral'}
        candidates={deferredReviewCandidates}
        selectedIds={deferredSelected}
        onToggle={(id) => toggleInSet(setDeferredSelected, id)}
        onToggleAll={(ids, checkAll) => toggleAllInSet(setDeferredSelected, ids, checkAll)}
        emptyText="No deferred students are due to resume this period."
        cohortFilter={cohortFilter}
        actions={
          <Button
            type="button"
            size="sm"
            variant="outline"
            disabled={isReadOnly || deferredVisibleSelected.length === 0 || isSaving}
            onClick={() =>
              openConfirm({
                kind: 'resume_deferred',
                title: `Resume ${deferredVisibleSelected.length} deferred student${deferredVisibleSelected.length === 1 ? '' : 's'}?`,
                description:
                  'Selected students will be set Active and placed In Class for the current period.',
                confirmLabel: 'Resume to In Class',
                studentIds: deferredVisibleSelected,
                defaultNote: `Resumed from deferral (${periodLabel} rollover review)`,
              })
            }
          >
            Resume ({deferredVisibleSelected.length})
          </Button>
        }
      />

      {/* Confirmation dialog */}
      <Dialog
        open={Boolean(pending)}
        onOpenChange={(open) => {
          if (!open && !isSaving) setPending(null);
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{pending?.title}</DialogTitle>
            <DialogDescription>{pending?.description}</DialogDescription>
          </DialogHeader>
          <DialogBody className="space-y-2">
            <label
              htmlFor="rollover-audit-note"
              className="block text-xs font-semibold text-text-primary"
            >
              Audit note <span className="font-normal text-text-muted">(optional)</span>
            </label>
            <Textarea
              id="rollover-audit-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={3}
              maxLength={2000}
              disabled={isSaving}
            />
          </DialogBody>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setPending(null)}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button type="button" onClick={executeConfirm} disabled={isSaving}>
              {isSaving ? (
                <>
                  <LoaderCircle className="size-3.5 animate-spin" />
                  Saving…
                </>
              ) : (
                pending?.confirmLabel ?? 'Confirm'
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
