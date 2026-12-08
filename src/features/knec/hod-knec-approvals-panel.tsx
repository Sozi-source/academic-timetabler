'use client';

import { useId, useMemo, useState, useTransition } from 'react';
import {
  CheckCircle2,
  Clock,
  Search,
  ShieldCheck,
  XCircle,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/ui/empty-state';
import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import { reviewStudentKnecSubmissionAction, type HodKnecActionState } from './actions';
import { KNEC_SITTING_MONTHS, type KnecSittingMonth } from './submissions';
import type {
  KnecSittingOutcome,
  KnecSubmissionApprovalStatus,
  StudentKnecDetailSubmission,
} from './types';

interface HodKnecApprovalsPanelProps {
  submissions: StudentKnecDetailSubmission[];
  onFeedback: (res: HodKnecActionState) => void;
}

function statusBadgeVariant(status: KnecSubmissionApprovalStatus) {
  if (status === 'approved') return 'success' as const;
  if (status === 'rejected') return 'danger' as const;
  return 'warning' as const;
}

function outcomeBadge(outcome: KnecSittingOutcome) {
  if (outcome === 'passed') return { variant: 'success' as const, label: 'Passed All' };
  if (outcome === 'referred') return { variant: 'warning' as const, label: 'Referred / Resit' };
  return { variant: 'institutional' as const, label: 'Awaiting Results' };
}

export function HodKnecApprovalsPanel({
  submissions,
  onFeedback,
}: HodKnecApprovalsPanelProps) {
  const searchInputId = useId();
  const reviewIndexId = useId();
  const reviewYearId = useId();
  const reviewNotesId = useId();

  const [statusFilter, setStatusFilter] = useState<'all' | KnecSubmissionApprovalStatus>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPending, startTransition] = useTransition();

  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [draftIndexNumber, setDraftIndexNumber] = useState('');
  const [draftMonth, setDraftMonth] = useState<KnecSittingMonth>('November');
  const [draftYear, setDraftYear] = useState<number>(2026);
  const [draftOutcome, setDraftOutcome] = useState<KnecSittingOutcome>('passed');
  const [draftFailedCodes, setDraftFailedCodes] = useState<string[]>([]);
  const [draftReviewNotes, setDraftReviewNotes] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const out: number[] = [];
    for (let y = currentYear + 1; y >= 2016; y -= 1) out.push(y);
    return out;
  }, [currentYear]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const s of submissions) {
      if (s.approvalStatus === 'pending') pending += 1;
      else if (s.approvalStatus === 'approved') approved += 1;
      else rejected += 1;
    }
    return { pending, approved, rejected, all: submissions.length };
  }, [submissions]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return submissions.filter((s) => {
      if (statusFilter !== 'all' && s.approvalStatus !== statusFilter) return false;
      if (!q) return true;
      return (
        s.studentName.toLowerCase().includes(q) ||
        s.admissionNumber.toLowerCase().includes(q) ||
        s.knecIndexNumber.toLowerCase().includes(q) ||
        s.moduleCode.toLowerCase().includes(q) ||
        s.seriesName.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, statusFilter, submissions]);

  const reviewing = useMemo(
    () => submissions.find((s) => s.id === reviewingId) ?? null,
    [reviewingId, submissions],
  );

  function openReviewDialog(sub: StudentKnecDetailSubmission) {
    setModalError(null);
    setDraftIndexNumber(sub.knecIndexNumber);
    setDraftMonth(sub.seriesMonth);
    setDraftYear(sub.seriesYear);
    setDraftOutcome(sub.sittingOutcome);
    setDraftFailedCodes([...sub.failedPaperCodes]);
    setDraftReviewNotes(sub.reviewNotes ?? '');
    setReviewingId(sub.id);
  }

  function handleQuickApprove(sub: StudentKnecDetailSubmission) {
    startTransition(async () => {
      const res = await reviewStudentKnecSubmissionAction({
        submissionId: sub.id,
        decision: 'approve',
      });
      onFeedback(res);
    });
  }

  function handleDialogSubmit(decision: 'approve' | 'reject') {
    if (!reviewing) return;
    if (decision === 'approve') {
      if (!draftIndexNumber.trim() || draftIndexNumber.trim().length < 3) {
        setModalError('Enter a valid KNEC index number (at least 3 characters).');
        return;
      }
      if (draftOutcome === 'referred' && draftFailedCodes.length === 0) {
        setModalError('Check at least one referred/failed paper before approving.');
        return;
      }
    }
    setModalError(null);

    startTransition(async () => {
      const res = await reviewStudentKnecSubmissionAction({
        submissionId: reviewing.id,
        decision,
        seriesMonth: draftMonth,
        seriesYear: draftYear,
        knecIndexNumber: draftIndexNumber.trim(),
        sittingOutcome: draftOutcome,
        failedPaperCodes: draftOutcome === 'referred' ? draftFailedCodes : [],
        reviewNotes: draftReviewNotes,
      });
      if (res.status === 'success') {
        setReviewingId(null);
        onFeedback(res);
      } else {
        setModalError(res.message ?? 'Unable to review submission.');
      }
    });
  }

  return (
    <div className="space-y-4">
      <Card className="p-4 border-border shadow-2xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-text-primary flex items-center gap-2">
              <ShieldCheck className="size-4 text-primary" aria-hidden="true" />
              <span>Student KNEC Detail &amp; Sitting Verifications</span>
            </h2>
            <p className="text-xs text-text-muted mt-0.5">
              Verify student-submitted KNEC index numbers, exam sittings (March / July / November), and referred papers before updating official progression.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-border-soft pt-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'pending' as const, label: `Pending (${counts.pending})` },
                { key: 'approved' as const, label: `Approved (${counts.approved})` },
                { key: 'rejected' as const, label: `Rejected (${counts.rejected})` },
                { key: 'all' as const, label: `All (${counts.all})` },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setStatusFilter(tab.key)}
                  className={`inline-flex h-8 items-center rounded-lg border px-2.5 text-xs font-bold transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white'
                      : 'border-border bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <div className="relative min-w-[240px]">
            <label htmlFor={searchInputId} className="sr-only">
              Search student KNEC submissions
            </label>
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
            <input
              id={searchInputId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search student, admission, index..."
              className="h-9 w-full rounded-lg border border-border bg-white pl-8 pr-3 text-xs"
            />
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <Card className="p-6 border-border shadow-2xs">
          <EmptyState
            icon={ShieldCheck}
            title={statusFilter === 'pending' ? 'No pending student KNEC updates' : 'No matching submissions'}
            description={
              statusFilter === 'pending'
                ? 'Student submissions for KNEC sitting details and referred papers will appear here for your approval.'
                : 'Try changing the status filter or search query.'
            }
          />
        </Card>
      ) : (
        <TableContainer>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Module</TableHead>
                <TableHead>Sitting</TableHead>
                <TableHead>Submitted Index</TableHead>
                <TableHead>Outcome &amp; Referred Papers</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((sub) => {
                const outcome = outcomeBadge(sub.sittingOutcome);
                const indexChanged =
                  sub.currentIndexNumber &&
                  sub.currentIndexNumber.trim().toLowerCase() !== sub.knecIndexNumber.trim().toLowerCase();

                return (
                  <TableRow key={sub.id}>
                    <TableCell>
                      <p className="font-semibold text-slate-900">{sub.studentName}</p>
                      <p className="font-mono text-[11px] text-slate-600">
                        {sub.admissionNumber}
                        {sub.programmeCode ? ` · ${sub.programmeCode}` : ''}
                        {sub.cohortName ? ` · ${sub.cohortName}` : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono font-bold text-slate-900">{sub.moduleCode}</p>
                      <p className="text-[11px] text-slate-500">
                        Current: {sub.currentModuleStatus ?? 'pending'}
                      </p>
                    </TableCell>
                    <TableCell className="font-semibold whitespace-nowrap">{sub.seriesName}</TableCell>
                    <TableCell>
                      <span className="font-mono font-bold text-slate-900">{sub.knecIndexNumber}</span>
                      {indexChanged ? (
                        <p className="text-[10px] text-amber-800">
                          Was: <span className="font-mono">{sub.currentIndexNumber}</span>
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant={outcome.variant}>{outcome.label}</Badge>
                        {sub.failedPaperCodes.length > 0 ? (
                          <p className="font-mono text-[11px] font-semibold text-amber-900">
                            {sub.failedPaperCodes.join(', ')}
                          </p>
                        ) : null}
                        {sub.studentNotes ? (
                          <p className="text-[11px] text-slate-500 max-w-xs truncate" title={sub.studentNotes}>
                            {sub.studentNotes}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge variant={statusBadgeVariant(sub.approvalStatus)}>
                          {sub.approvalStatus === 'approved' ? (
                            <CheckCircle2 className="size-3" aria-hidden="true" />
                          ) : sub.approvalStatus === 'rejected' ? (
                            <XCircle className="size-3" aria-hidden="true" />
                          ) : (
                            <Clock className="size-3" aria-hidden="true" />
                          )}
                          <span className="capitalize">{sub.approvalStatus}</span>
                        </Badge>
                        {sub.reviewNotes ? (
                          <p className="text-[11px] text-slate-500 max-w-[180px] truncate" title={sub.reviewNotes}>
                            {sub.reviewNotes}
                          </p>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      {sub.approvalStatus === 'pending' ? (
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => openReviewDialog(sub)}
                            className="h-7 px-2.5 text-[11px]"
                          >
                            Review
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleQuickApprove(sub)}
                            className="h-7 px-2.5 text-[11px]"
                          >
                            Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {sub.reviewedAt
                            ? new Date(sub.reviewedAt).toLocaleDateString('en-KE')
                            : 'Reviewed'}
                        </span>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {/* Review & Verify Dialog */}
      <Dialog
        open={Boolean(reviewing)}
        onOpenChange={(open) => {
          if (!open) setReviewingId(null);
        }}
      >
        <DialogContent className="max-w-2xl">
          {reviewing ? (
            <>
              <DialogHeader>
                <DialogTitle>
                  Verify KNEC Details · {reviewing.studentName}
                </DialogTitle>
                <DialogDescription>
                  {reviewing.admissionNumber} · {reviewing.moduleCode} ({reviewing.moduleTitle}) · Current status:{' '}
                  <strong>{reviewing.currentModuleStatus ?? 'pending'}</strong>
                </DialogDescription>
              </DialogHeader>

              <DialogBody className="space-y-4">
                <div className="grid gap-3 sm:grid-cols-12">
                  <div className="sm:col-span-5 space-y-1">
                    <label htmlFor={reviewIndexId} className="block text-xs font-bold text-text-primary">
                      KNEC Index Number <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={reviewIndexId}
                      type="text"
                      value={draftIndexNumber}
                      onChange={(e) => setDraftIndexNumber(e.target.value)}
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="h-9 w-full rounded-lg border border-border bg-white px-3 text-xs font-mono font-bold"
                    />
                  </div>

                  <fieldset className="sm:col-span-4 space-y-1">
                    <legend className="text-xs font-bold text-text-primary">Sitting Month</legend>
                    <div className="grid grid-cols-3 gap-1">
                      {KNEC_SITTING_MONTHS.map((m) => (
                        <label
                          key={m}
                          className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border text-[11px] font-semibold ${
                            draftMonth === m
                              ? 'border-primary bg-primary-soft text-primary-deep'
                              : 'border-border bg-white text-slate-700'
                          }`}
                        >
                          <input
                            type="radio"
                            name="hodReviewMonth"
                            value={m}
                            checked={draftMonth === m}
                            onChange={() => setDraftMonth(m)}
                            className="sr-only"
                          />
                          <span>{m.slice(0, 3)}</span>
                        </label>
                      ))}
                    </div>
                  </fieldset>

                  <div className="sm:col-span-3 space-y-1">
                    <label htmlFor={reviewYearId} className="block text-xs font-bold text-text-primary">
                      Year
                    </label>
                    <select
                      id={reviewYearId}
                      value={draftYear}
                      onChange={(e) => setDraftYear(Number(e.target.value))}
                      className="h-9 w-full rounded-lg border border-border bg-white px-2 text-xs font-mono font-bold"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <fieldset className="space-y-1.5">
                  <legend className="text-xs font-bold text-text-primary">Verified Sitting Outcome</legend>
                  <div className="grid gap-2 sm:grid-cols-3">
                    {(
                      [
                        { value: 'passed' as const, label: 'Passed All Units' },
                        { value: 'referred' as const, label: 'Referred / Failed' },
                        { value: 'awaiting_results' as const, label: 'Awaiting Results' },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border px-2.5 text-xs font-semibold ${
                          draftOutcome === opt.value
                            ? 'border-primary bg-primary-soft/60 text-primary-deep'
                            : 'border-border bg-white text-slate-700'
                        }`}
                      >
                        <input
                          type="radio"
                          name="hodReviewOutcome"
                          value={opt.value}
                          checked={draftOutcome === opt.value}
                          onChange={() => {
                            setDraftOutcome(opt.value);
                            setModalError(null);
                          }}
                          className="size-3.5 accent-[#0b4f4a]"
                        />
                        <span>{opt.label}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                {draftOutcome === 'referred' ? (
                  <fieldset className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/50 p-3">
                    <legend className="text-xs font-bold text-amber-950">
                      Referred / Failed Papers ({draftFailedCodes.length} selected)
                    </legend>
                    <div className="space-y-1.5">
                      {reviewing.modulePapers.map((p) => {
                        const checked = draftFailedCodes.includes(p.paperCode);
                        const cbId = `hod-refer-${p.paperCode.replace(/[^a-zA-Z0-9]/g, '-')}`;
                        return (
                          <label
                            key={p.id}
                            htmlFor={cbId}
                            className="flex min-h-9 cursor-pointer items-start gap-2 rounded-lg border border-border bg-white px-2.5 py-1.5 text-xs"
                          >
                            <input
                              id={cbId}
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setDraftFailedCodes((prev) =>
                                  checked
                                    ? prev.filter((c) => c !== p.paperCode)
                                    : [...prev, p.paperCode],
                                )
                              }
                              className="mt-0.5 size-4 shrink-0 accent-[#0b4f4a]"
                            />
                            <span>
                              <span className="font-mono font-bold text-slate-900">{p.paperCode}</span>{' '}
                              <span className="text-slate-700">{p.paperName}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ) : null}

                {reviewing.studentNotes ? (
                  <div className="rounded-lg border border-border bg-slate-50 px-3 py-2 text-xs text-slate-700">
                    <strong>Student remarks:</strong> {reviewing.studentNotes}
                  </div>
                ) : null}

                <div className="space-y-1">
                  <label htmlFor={reviewNotesId} className="block text-xs font-bold text-text-primary">
                    HOD Verification / Rejection Notes
                  </label>
                  <textarea
                    id={reviewNotesId}
                    rows={2}
                    value={draftReviewNotes}
                    onChange={(e) => setDraftReviewNotes(e.target.value)}
                    placeholder="Optional approval note or reason if rejecting..."
                    className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs"
                  />
                </div>

                {modalError ? (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900" role="alert">
                    {modalError}
                  </p>
                ) : null}
              </DialogBody>

              <DialogFooter className="sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setReviewingId(null)}
                >
                  Cancel
                </Button>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleDialogSubmit('reject')}
                    className="border-rose-300 text-rose-800 hover:bg-rose-50"
                  >
                    Reject
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleDialogSubmit('approve')}
                  >
                    {isPending ? 'Saving...' : 'Verify & Approve'}
                  </Button>
                </div>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
