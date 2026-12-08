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
  if (outcome === 'passed') return { variant: 'success' as const, label: 'Passed' };
  if (outcome === 'referred') return { variant: 'warning' as const, label: 'Referred' };
  return { variant: 'institutional' as const, label: 'Awaiting' };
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
        setModalError('Enter a valid KNEC index number.');
        return;
      }
      if (draftOutcome === 'referred' && draftFailedCodes.length === 0) {
        setModalError('Select at least one referred paper.');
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
        setModalError(res.message ?? 'Unable to save review.');
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl border border-border bg-white px-3.5 py-2.5 shadow-2xs">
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
                className={`inline-flex h-7 items-center rounded-md border px-2.5 text-[11px] font-bold transition ${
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

        <div className="relative w-full sm:w-64">
          <label htmlFor={searchInputId} className="sr-only">
            Search submissions
          </label>
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-slate-400" />
          <input
            id={searchInputId}
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter name, adm, index..."
            className="h-8 w-full rounded-lg border border-border bg-white pl-8 pr-2.5 text-xs"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <Card className="p-5 border-border shadow-2xs">
          <EmptyState
            icon={ShieldCheck}
            title={statusFilter === 'pending' ? 'No pending submissions' : 'No matching records'}
            description={statusFilter === 'pending' ? 'All student KNEC updates reviewed.' : 'Adjust filter or search.'}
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
                <TableHead>Index No.</TableHead>
                <TableHead>Outcome</TableHead>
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
                      <p className="text-xs font-semibold text-slate-900">{sub.studentName}</p>
                      <p className="font-mono text-[10px] text-slate-500">
                        {sub.admissionNumber}
                        {sub.programmeCode ? ` · ${sub.programmeCode}` : ''}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="font-mono text-xs font-bold text-slate-900">{sub.moduleCode}</p>
                      <p className="text-[10px] text-slate-500 capitalize">
                        {sub.currentModuleStatus ?? 'pending'}
                      </p>
                    </TableCell>
                    <TableCell className="text-xs font-semibold whitespace-nowrap">{sub.seriesName}</TableCell>
                    <TableCell>
                      <span className="font-mono text-xs font-bold text-slate-900">{sub.knecIndexNumber}</span>
                      {indexChanged ? (
                        <p className="text-[10px] text-amber-800 font-mono">
                          prev: {sub.currentIndexNumber}
                        </p>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge variant={outcome.variant}>{outcome.label}</Badge>
                        {sub.failedPaperCodes.length > 0 ? (
                          <span className="font-mono text-[11px] font-semibold text-amber-900">
                            {sub.failedPaperCodes.join(', ')}
                          </span>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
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
                    </TableCell>
                    <TableCell className="text-right">
                      {sub.approvalStatus === 'pending' ? (
                        <div className="inline-flex items-center gap-1">
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            disabled={isPending}
                            onClick={() => openReviewDialog(sub)}
                            className="h-7 px-2 text-[11px]"
                          >
                            Review
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            disabled={isPending}
                            onClick={() => handleQuickApprove(sub)}
                            className="h-7 px-2 text-[11px]"
                          >
                            Approve
                          </Button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">
                          {sub.reviewedAt
                            ? new Date(sub.reviewedAt).toLocaleDateString('en-KE')
                            : '—'}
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
        <DialogContent className="max-w-xl">
          {reviewing ? (
            <>
              <DialogHeader className="px-5 py-3.5 pr-12">
                <DialogTitle className="text-sm font-bold">
                  {reviewing.studentName} · {reviewing.moduleCode}
                </DialogTitle>
                <DialogDescription className="text-[11px] mt-0.5">
                  {reviewing.admissionNumber} · Current: <strong className="capitalize">{reviewing.currentModuleStatus ?? 'pending'}</strong>
                </DialogDescription>
              </DialogHeader>

              <DialogBody className="px-5 py-3.5 space-y-3">
                <div className="grid gap-2.5 sm:grid-cols-12">
                  <div className="sm:col-span-5 space-y-1">
                    <label htmlFor={reviewIndexId} className="block text-[11px] font-semibold text-text-secondary">
                      Index No. <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id={reviewIndexId}
                      type="text"
                      value={draftIndexNumber}
                      onChange={(e) => setDraftIndexNumber(e.target.value)}
                      autoCorrect="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      className="h-8 w-full rounded-lg border border-border bg-white px-2.5 text-xs font-mono font-bold"
                    />
                  </div>

                  <fieldset className="sm:col-span-4 space-y-1">
                    <legend className="text-[11px] font-semibold text-text-secondary">Month</legend>
                    <div className="grid grid-cols-3 gap-1">
                      {KNEC_SITTING_MONTHS.map((m) => (
                        <label
                          key={m}
                          className={`flex h-8 cursor-pointer items-center justify-center rounded-lg border text-[11px] font-semibold ${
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
                    <label htmlFor={reviewYearId} className="block text-[11px] font-semibold text-text-secondary">
                      Year
                    </label>
                    <select
                      id={reviewYearId}
                      value={draftYear}
                      onChange={(e) => setDraftYear(Number(e.target.value))}
                      className="h-8 w-full rounded-lg border border-border bg-white px-2 text-xs font-mono font-bold"
                    >
                      {yearOptions.map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <fieldset className="space-y-1">
                  <legend className="text-[11px] font-semibold text-text-secondary">Outcome</legend>
                  <div className="grid gap-1.5 sm:grid-cols-3">
                    {(
                      [
                        { value: 'passed' as const, label: 'Passed All' },
                        { value: 'referred' as const, label: 'Referred / Fail' },
                        { value: 'awaiting_results' as const, label: 'Awaiting Results' },
                      ] as const
                    ).map((opt) => (
                      <label
                        key={opt.value}
                        className={`flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold ${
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
                  <fieldset className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50/40 p-2.5">
                    <legend className="text-[11px] font-bold text-amber-950">
                      Referred Papers ({draftFailedCodes.length}/{reviewing.modulePapers.length})
                    </legend>
                    <div className="divide-y divide-border-soft rounded-md border border-border bg-white">
                      {reviewing.modulePapers.map((p) => {
                        const checked = draftFailedCodes.includes(p.paperCode);
                        const cbId = `hod-refer-${p.paperCode.replace(/[^a-zA-Z0-9]/g, '-')}`;
                        return (
                          <label
                            key={p.id}
                            htmlFor={cbId}
                            className="flex min-h-8 cursor-pointer items-start gap-2 px-2.5 py-1.5 text-[11px]"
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
                              className="mt-0.5 size-3.5 shrink-0 accent-[#0b4f4a]"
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
                  <p className="rounded border border-border bg-slate-50 px-2.5 py-1.5 text-[11px] text-slate-700">
                    <strong>Student note:</strong> {reviewing.studentNotes}
                  </p>
                ) : null}

                <div className="space-y-1">
                  <label htmlFor={reviewNotesId} className="block text-[11px] font-semibold text-text-secondary">
                    Review Note
                  </label>
                  <input
                    id={reviewNotesId}
                    type="text"
                    value={draftReviewNotes}
                    onChange={(e) => setDraftReviewNotes(e.target.value)}
                    placeholder="Optional note"
                    className="h-8 w-full rounded-lg border border-border bg-white px-2.5 text-xs"
                  />
                </div>

                {modalError ? (
                  <p className="rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-900" role="alert">
                    {modalError}
                  </p>
                ) : null}
              </DialogBody>

              <DialogFooter className="px-5 py-3 sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isPending}
                  onClick={() => setReviewingId(null)}
                  className="h-8 text-xs"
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
                    className="h-8 text-xs border-rose-300 text-rose-800 hover:bg-rose-50"
                  >
                    Reject
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    disabled={isPending}
                    onClick={() => handleDialogSubmit('approve')}
                    className="h-8 text-xs"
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
