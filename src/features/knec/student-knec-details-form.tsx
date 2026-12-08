'use client';

import { useActionState, useId, useMemo, useRef, useState, useTransition } from 'react';
import {
  CheckCircle2,
  Clock,
  FileEdit,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import {
  submitStudentKnecDetailsAction,
  withdrawStudentKnecSubmissionAction,
  type StudentKnecDetailSubmissionState,
} from './student-actions';
import { KNEC_SITTING_MONTHS, type KnecSittingMonth } from './submissions';
import type {
  KnecSittingOutcome,
  StudentKnecDetailSubmission,
  StudentKnecSummary,
} from './types';

interface StudentKnecDetailsFormProps {
  summary: StudentKnecSummary;
  submissions: StudentKnecDetailSubmission[];
}

const initialState: StudentKnecDetailSubmissionState = {
  status: 'idle',
  message: null,
};

function approvalBadgeVariant(status: StudentKnecDetailSubmission['approvalStatus']) {
  if (status === 'approved') return 'success' as const;
  if (status === 'rejected') return 'danger' as const;
  return 'warning' as const;
}

function approvalLabel(status: StudentKnecDetailSubmission['approvalStatus']) {
  if (status === 'approved') return 'Approved by HOD';
  if (status === 'rejected') return 'Rejected';
  return 'Pending HOD Verification';
}

function outcomeLabel(outcome: KnecSittingOutcome) {
  if (outcome === 'passed') return 'Passed all units';
  if (outcome === 'referred') return 'Referred / Failed units';
  return 'Sat · Awaiting results';
}

export function StudentKnecDetailsForm({
  summary,
  submissions,
}: StudentKnecDetailsFormProps) {
  const headingId = useId();
  const moduleSelectId = useId();
  const yearSelectId = useId();
  const indexInputId = useId();
  const notesInputId = useId();
  const failedErrorId = useId();

  const firstPaperCheckboxRef = useRef<HTMLInputElement | null>(null);

  const [state, formAction, isPending] = useActionState(
    submitStudentKnecDetailsAction,
    initialState,
  );
  const [withdrawFeedback, setWithdrawFeedback] = useState<string | null>(null);
  const [isWithdrawing, startWithdraw] = useTransition();

  const currentYear = new Date().getFullYear();
  const yearOptions = useMemo(() => {
    const years: number[] = [];
    for (let y = currentYear + 1; y >= 2016; y -= 1) {
      years.push(y);
    }
    return years;
  }, [currentYear]);

  const defaultModule =
    summary.modules.find((m) => m.status === 'resit' || m.status === 'pending') ??
    summary.modules[0];

  const [selectedModuleId, setSelectedModuleId] = useState<string>(defaultModule?.module.id ?? '');
  const [seriesMonth, setSeriesMonth] = useState<KnecSittingMonth>('November');
  const [seriesYear, setSeriesYear] = useState<number>(Math.min(currentYear, 2026));
  const [knecIndexNumber, setKnecIndexNumber] = useState<string>(summary.knecIndexNumber ?? '');
  const [sittingOutcome, setSittingOutcome] = useState<KnecSittingOutcome>(
    defaultModule?.status === 'resit' ? 'referred' : 'passed',
  );
  const [checkedFailedCodes, setCheckedFailedCodes] = useState<string[]>(
    defaultModule?.status === 'resit' ? [...defaultModule.resitPaperCodes] : [],
  );
  const [clientError, setClientError] = useState<string | null>(null);

  const selectedModule = useMemo(
    () =>
      summary.modules.find((m) => m.module.id === selectedModuleId) ??
      summary.modules[0] ??
      null,
    [selectedModuleId, summary.modules],
  );

  const modulePapers = selectedModule?.module.papers ?? [];

  function handleModuleChange(nextModuleId: string) {
    setSelectedModuleId(nextModuleId);
    setClientError(null);
    const nextMod = summary.modules.find((m) => m.module.id === nextModuleId);
    if (nextMod?.status === 'resit' && nextMod.resitPaperCodes.length > 0) {
      setSittingOutcome('referred');
      setCheckedFailedCodes([...nextMod.resitPaperCodes]);
    } else {
      setCheckedFailedCodes([]);
    }
  }

  function toggleFailedPaper(paperCode: string) {
    setClientError(null);
    setCheckedFailedCodes((prev) =>
      prev.includes(paperCode) ? prev.filter((c) => c !== paperCode) : [...prev, paperCode],
    );
  }

  function toggleAllModulePapers() {
    setClientError(null);
    const allCodes = modulePapers.map((p) => p.paperCode);
    const allSelected = allCodes.length > 0 && allCodes.every((c) => checkedFailedCodes.includes(c));
    setCheckedFailedCodes(allSelected ? [] : allCodes);
  }

  function handleClientValidation(e: React.FormEvent<HTMLFormElement>) {
    if (sittingOutcome === 'referred' && checkedFailedCodes.length === 0) {
      e.preventDefault();
      setClientError('Please check at least one unit/paper you were referred or failed in.');
      firstPaperCheckboxRef.current?.focus();
      return;
    }
    setClientError(null);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 id={headingId} className="text-sm font-bold text-text-primary flex items-center gap-2">
          <FileEdit className="size-4 text-primary" aria-hidden="true" />
          <span>Update KNEC Sitting &amp; Failed Papers</span>
        </h2>
        <p className="text-xs text-text-muted mt-0.5">
          Record when you sat a KNEC module (March, July, or November), your exam index number, and any referred/failed units. Your HOD will verify and approve before records update.
        </p>
      </div>

      {summary.modules.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface-subtle p-3 text-xs text-text-muted">
          No KNEC modules are configured for your programme track yet. Contact your HOD.
        </p>
      ) : (
        <form
          action={formAction}
          onSubmit={handleClientValidation}
          aria-labelledby={headingId}
          className="space-y-4"
        >
          {/* Module selector */}
          <div className="space-y-1">
            <label htmlFor={moduleSelectId} className="block text-xs font-bold text-text-primary">
              KNEC Module <span aria-hidden="true">*</span>
            </label>
            <select
              id={moduleSelectId}
              name="moduleId"
              required
              value={selectedModule?.module.id ?? ''}
              onChange={(e) => handleModuleChange(e.target.value)}
              className="h-11 w-full rounded-lg border border-border bg-white px-3 text-xs font-semibold text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {summary.modules.map((item) => (
                <option key={item.module.id} value={item.module.id}>
                  {item.module.moduleCode} · {item.module.title}
                </option>
              ))}
            </select>
          </div>

          {/* Sitting Month (Radio buttons: 3 options) + Year */}
          <div className="grid gap-3 sm:grid-cols-12 items-start">
            <fieldset className="sm:col-span-8 space-y-1.5">
              <legend className="text-xs font-bold text-text-primary">
                Exam Sitting Month <span aria-hidden="true">*</span>
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {KNEC_SITTING_MONTHS.map((month) => {
                  const id = `knec-month-${month.toLowerCase()}`;
                  const checked = seriesMonth === month;
                  return (
                    <label
                      key={month}
                      htmlFor={id}
                      className={`flex min-h-11 cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2 text-xs font-semibold transition ${
                        checked
                          ? 'border-primary bg-primary-soft text-primary-deep'
                          : 'border-border bg-white text-text-primary hover:bg-surface-subtle'
                      }`}
                    >
                      <input
                        id={id}
                        type="radio"
                        name="seriesMonth"
                        value={month}
                        checked={checked}
                        onChange={() => setSeriesMonth(month)}
                        className="size-3.5 accent-[#0b4f4a]"
                      />
                      <span>{month}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="sm:col-span-4 space-y-1.5">
              <label htmlFor={yearSelectId} className="block text-xs font-bold text-text-primary">
                Year <span aria-hidden="true">*</span>
              </label>
              <select
                id={yearSelectId}
                name="seriesYear"
                required
                value={seriesYear}
                onChange={(e) => setSeriesYear(Number(e.target.value))}
                className="h-11 w-full rounded-lg border border-border bg-white px-2.5 text-xs font-mono font-bold text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* KNEC Index Number */}
          <div className="space-y-1">
            <label htmlFor={indexInputId} className="block text-xs font-bold text-text-primary">
              KNEC Index Number for that Exam <span aria-hidden="true">*</span>
            </label>
            <input
              id={indexInputId}
              name="knecIndexNumber"
              type="text"
              required
              minLength={3}
              maxLength={40}
              value={knecIndexNumber}
              onChange={(e) => setKnecIndexNumber(e.target.value)}
              placeholder="e.g. 2071330075"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              className="h-11 w-full rounded-lg border border-border bg-white px-3 text-sm font-mono text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          {/* Sitting Outcome */}
          <fieldset className="space-y-2 rounded-xl border border-border bg-surface-subtle/40 p-3">
            <legend className="px-1 text-xs font-bold text-text-primary">
              Exam Result Status <span aria-hidden="true">*</span>
            </legend>
            <div className="space-y-1.5">
              {(
                [
                  {
                    value: 'passed' as const,
                    label: 'Passed all units in this module',
                    hint: 'You cleared all papers and are ready for the next module.',
                  },
                  {
                    value: 'referred' as const,
                    label: 'Referred / Failed some units',
                    hint: 'Mark the failed units below so you can book those resit papers first.',
                  },
                  {
                    value: 'awaiting_results' as const,
                    label: 'Sat examination · Awaiting results',
                    hint: 'Results for this sitting have not been released yet.',
                  },
                ] as const
              ).map((opt) => {
                const radioId = `outcome-${opt.value}`;
                const checked = sittingOutcome === opt.value;
                return (
                  <label
                    key={opt.value}
                    htmlFor={radioId}
                    className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition ${
                      checked
                        ? 'border-primary bg-primary-soft/60'
                        : 'border-border bg-white hover:bg-surface-subtle'
                    }`}
                  >
                    <input
                      id={radioId}
                      type="radio"
                      name="sittingOutcome"
                      value={opt.value}
                      checked={checked}
                      onChange={() => {
                        setSittingOutcome(opt.value);
                        setClientError(null);
                      }}
                      className="mt-0.5 size-4 shrink-0 accent-[#0b4f4a]"
                    />
                    <span className="block">
                      <span className="block text-xs font-bold text-text-primary">{opt.label}</span>
                      <span className="block text-[11px] text-text-muted">{opt.hint}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {/* Referred / Failed Units Checkboxes */}
          {sittingOutcome === 'referred' ? (
            <fieldset
              aria-describedby={clientError ? failedErrorId : undefined}
              className="space-y-2 rounded-xl border border-amber-300 bg-amber-50/50 p-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <legend className="text-xs font-bold text-amber-950">
                  Mark Failed / Referred Units ({checkedFailedCodes.length} of {modulePapers.length} selected){' '}
                  <span aria-hidden="true">*</span>
                </legend>
                <button
                  type="button"
                  onClick={toggleAllModulePapers}
                  className="inline-flex h-7 items-center rounded-md border border-amber-300 bg-white px-2 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
                >
                  {modulePapers.length > 0 &&
                  modulePapers.every((p) => checkedFailedCodes.includes(p.paperCode))
                    ? 'Clear All'
                    : 'Select All'}
                </button>
              </div>

              <div className="space-y-1.5">
                {modulePapers.map((paper, idx) => {
                  const cbId = `refer-${paper.paperCode.replace(/[^a-zA-Z0-9]/g, '-')}`;
                  const isChecked = checkedFailedCodes.includes(paper.paperCode);
                  return (
                    <label
                      key={paper.id}
                      htmlFor={cbId}
                      className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 transition ${
                        isChecked
                          ? 'border-amber-500 bg-white'
                          : 'border-border bg-white/90 hover:bg-white'
                      }`}
                    >
                      <input
                        ref={idx === 0 ? firstPaperCheckboxRef : undefined}
                        id={cbId}
                        type="checkbox"
                        name="failedPaperCodes"
                        value={paper.paperCode}
                        checked={isChecked}
                        aria-invalid={clientError ? 'true' : undefined}
                        onChange={() => toggleFailedPaper(paper.paperCode)}
                        className="mt-0.5 size-4 shrink-0 rounded border-slate-400 accent-[#0b4f4a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00756a]"
                      />
                      <span className="text-xs text-text-primary leading-snug">
                        <span className="font-mono font-bold">{paper.paperCode}</span>{' '}
                        <span>{paper.paperName}</span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {clientError ? (
                <p id={failedErrorId} className="text-xs font-semibold text-rose-700" role="alert">
                  {clientError}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          {/* Optional notes */}
          <div className="space-y-1">
            <label htmlFor={notesInputId} className="block text-xs font-bold text-text-primary">
              Additional Remarks (Optional)
            </label>
            <textarea
              id={notesInputId}
              name="studentNotes"
              rows={2}
              maxLength={400}
              placeholder="e.g. Sat at main centre, slip reference, or any note for HOD..."
              className="w-full rounded-lg border border-border bg-white px-3 py-2 text-xs text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div aria-live="polite">
            {state.status !== 'idle' && state.message ? (
              <div
                className={`rounded-lg border px-3 py-2.5 text-xs font-semibold ${
                  state.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {state.message}
              </div>
            ) : null}
            {withdrawFeedback ? (
              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800">
                {withdrawFeedback}
              </div>
            ) : null}
          </div>

          <Button type="submit" disabled={isPending} className="w-full h-11 font-bold">
            {isPending ? (
              <>
                <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                <span>Submitting for Verification...</span>
              </>
            ) : (
              'Submit KNEC Details for HOD Approval'
            )}
          </Button>
        </form>
      )}

      {/* Submission History */}
      {submissions.length > 0 ? (
        <div className="border-t border-border pt-4 space-y-2.5">
          <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
            My Submitted KNEC Updates ({submissions.length})
          </h3>
          <div className="space-y-2">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="rounded-xl border border-border bg-surface-subtle/50 p-3 space-y-1.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    {sub.approvalStatus === 'approved' ? (
                      <CheckCircle2 className="size-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                    ) : sub.approvalStatus === 'rejected' ? (
                      <XCircle className="size-3.5 text-rose-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock className="size-3.5 text-amber-700 shrink-0" aria-hidden="true" />
                    )}
                    <span className="text-xs font-extrabold text-text-primary">
                      {sub.moduleCode} · {sub.seriesName}
                    </span>
                  </div>
                  <Badge variant={approvalBadgeVariant(sub.approvalStatus)}>
                    {approvalLabel(sub.approvalStatus)}
                  </Badge>
                </div>

                <div className="text-[11px] text-text-secondary space-y-0.5">
                  <p>
                    Index No.: <span className="font-mono font-bold text-text-primary">{sub.knecIndexNumber}</span> ·{' '}
                    <span>{outcomeLabel(sub.sittingOutcome)}</span>
                  </p>
                  {sub.failedPaperCodes.length > 0 ? (
                    <p className="font-semibold text-amber-900">
                      Referred units: <span className="font-mono">{sub.failedPaperCodes.join(', ')}</span>
                    </p>
                  ) : null}
                  {sub.reviewNotes ? (
                    <p className="text-text-muted">
                      HOD note: <em>{sub.reviewNotes}</em>
                    </p>
                  ) : null}
                </div>

                {sub.approvalStatus === 'pending' ? (
                  <div className="pt-1 flex justify-end">
                    <button
                      type="button"
                      disabled={isWithdrawing}
                      onClick={() => {
                        startWithdraw(async () => {
                          const res = await withdrawStudentKnecSubmissionAction({ submissionId: sub.id });
                          setWithdrawFeedback(res.message);
                        });
                      }}
                      className="inline-flex h-7 items-center gap-1 rounded-md border border-border bg-white px-2 text-[11px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 disabled:opacity-50"
                    >
                      <Trash2 className="size-3" aria-hidden="true" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
