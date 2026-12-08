'use client';

import { useActionState, useId, useMemo, useRef, useState, useTransition } from 'react';
import {
  CheckCircle2,
  Clock,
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
  if (status === 'approved') return 'Approved';
  if (status === 'rejected') return 'Rejected';
  return 'Pending';
}

function outcomeLabel(outcome: KnecSittingOutcome) {
  if (outcome === 'passed') return 'Passed All';
  if (outcome === 'referred') return 'Referred';
  return 'Awaiting Results';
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
      setClientError('Select at least one failed unit.');
      firstPaperCheckboxRef.current?.focus();
      return;
    }
    setClientError(null);
  }

  return (
    <div className="space-y-3.5">
      <div className="flex items-center justify-between gap-2">
        <h2 id={headingId} className="text-xs font-bold uppercase tracking-wider text-text-secondary">
          KNEC Sitting Record
        </h2>
        <span className="text-[10px] font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded px-1.5 py-0.5">
          HOD Verified
        </span>
      </div>

      {summary.modules.length === 0 ? (
        <p className="rounded-lg border border-border bg-surface-subtle p-2.5 text-[11px] text-text-muted">
          No KNEC modules configured for your track.
        </p>
      ) : (
        <form
          action={formAction}
          onSubmit={handleClientValidation}
          aria-labelledby={headingId}
          className="space-y-3"
        >
          <div className="space-y-1">
            <label htmlFor={moduleSelectId} className="block text-[11px] font-semibold text-text-secondary">
              Module <span aria-hidden="true">*</span>
            </label>
            <select
              id={moduleSelectId}
              name="moduleId"
              required
              value={selectedModule?.module.id ?? ''}
              onChange={(e) => handleModuleChange(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {summary.modules.map((item) => (
                <option key={item.module.id} value={item.module.id}>
                  {item.module.moduleCode} · {item.module.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-12 items-end">
            <fieldset className="sm:col-span-8 space-y-1">
              <legend className="text-[11px] font-semibold text-text-secondary">
                Sitting Month <span aria-hidden="true">*</span>
              </legend>
              <div className="grid grid-cols-3 gap-1.5">
                {KNEC_SITTING_MONTHS.map((month) => {
                  const id = `knec-month-${month.toLowerCase()}`;
                  const checked = seriesMonth === month;
                  return (
                    <label
                      key={month}
                      htmlFor={id}
                      className={`flex h-9 cursor-pointer items-center justify-center gap-1 rounded-lg border px-2 text-[11px] font-semibold transition ${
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
                        className="size-3 accent-[#0b4f4a]"
                      />
                      <span>{month.slice(0, 3)}</span>
                    </label>
                  );
                })}
              </div>
            </fieldset>

            <div className="sm:col-span-4 space-y-1">
              <label htmlFor={yearSelectId} className="block text-[11px] font-semibold text-text-secondary">
                Year <span aria-hidden="true">*</span>
              </label>
              <select
                id={yearSelectId}
                name="seriesYear"
                required
                value={seriesYear}
                onChange={(e) => setSeriesYear(Number(e.target.value))}
                className="h-9 w-full rounded-lg border border-border bg-white px-2 text-xs font-mono font-semibold text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                {yearOptions.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor={indexInputId} className="block text-[11px] font-semibold text-text-secondary">
              KNEC Index No. <span aria-hidden="true">*</span>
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
              className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs font-mono text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <fieldset className="space-y-1.5">
            <legend className="text-[11px] font-semibold text-text-secondary">
              Result <span aria-hidden="true">*</span>
            </legend>
            <div className="grid gap-1.5 sm:grid-cols-3">
              {(
                [
                  { value: 'passed' as const, label: 'Passed All' },
                  { value: 'referred' as const, label: 'Referred / Fail' },
                  { value: 'awaiting_results' as const, label: 'Awaiting Results' },
                ] as const
              ).map((opt) => {
                const radioId = `outcome-${opt.value}`;
                const checked = sittingOutcome === opt.value;
                return (
                  <label
                    key={opt.value}
                    htmlFor={radioId}
                    className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 text-[11px] font-semibold transition ${
                      checked
                        ? 'border-primary bg-primary-soft/70 text-primary-deep'
                        : 'border-border bg-white text-text-primary hover:bg-surface-subtle'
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
                      className="size-3.5 shrink-0 accent-[#0b4f4a]"
                    />
                    <span className="truncate">{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {sittingOutcome === 'referred' ? (
            <fieldset
              aria-describedby={clientError ? failedErrorId : undefined}
              className="space-y-1.5 rounded-lg border border-amber-300 bg-amber-50/40 p-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <legend className="text-[11px] font-bold text-amber-950">
                  Failed Units ({checkedFailedCodes.length}/{modulePapers.length}) <span aria-hidden="true">*</span>
                </legend>
                <button
                  type="button"
                  onClick={toggleAllModulePapers}
                  className="inline-flex h-6 items-center rounded border border-amber-300 bg-white px-2 text-[10px] font-bold text-amber-900 hover:bg-amber-100"
                >
                  {modulePapers.length > 0 &&
                  modulePapers.every((p) => checkedFailedCodes.includes(p.paperCode))
                    ? 'Clear'
                    : 'All'}
                </button>
              </div>

              <div className="divide-y divide-border-soft rounded-md border border-border bg-white">
                {modulePapers.map((paper, idx) => {
                  const cbId = `refer-${paper.paperCode.replace(/[^a-zA-Z0-9]/g, '-')}`;
                  const isChecked = checkedFailedCodes.includes(paper.paperCode);
                  return (
                    <label
                      key={paper.id}
                      htmlFor={cbId}
                      className={`flex min-h-9 cursor-pointer items-start gap-2 px-2.5 py-1.5 transition ${
                        isChecked ? 'bg-amber-50/70' : 'hover:bg-surface-subtle'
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
                        className="mt-0.5 size-3.5 shrink-0 rounded border-slate-400 accent-[#0b4f4a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00756a]"
                      />
                      <span className="text-[11px] text-text-primary leading-snug">
                        <span className="font-mono font-bold">{paper.paperCode}</span>{' '}
                        <span className="text-text-secondary">{paper.paperName}</span>
                      </span>
                    </label>
                  );
                })}
              </div>

              {clientError ? (
                <p id={failedErrorId} className="text-[11px] font-semibold text-rose-700" role="alert">
                  {clientError}
                </p>
              ) : null}
            </fieldset>
          ) : null}

          <div className="space-y-1">
            <label htmlFor={notesInputId} className="block text-[11px] font-semibold text-text-secondary">
              Notes (Optional)
            </label>
            <input
              id={notesInputId}
              name="studentNotes"
              type="text"
              maxLength={400}
              placeholder="Optional note"
              className="h-9 w-full rounded-lg border border-border bg-white px-2.5 text-xs text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div aria-live="polite">
            {state.status !== 'idle' && state.message ? (
              <div
                className={`rounded-lg border px-2.5 py-2 text-[11px] font-semibold ${
                  state.status === 'success'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                    : 'border-rose-200 bg-rose-50 text-rose-900'
                }`}
              >
                {state.message}
              </div>
            ) : null}
            {withdrawFeedback ? (
              <div className="mt-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-800">
                {withdrawFeedback}
              </div>
            ) : null}
          </div>

          <Button type="submit" disabled={isPending} className="w-full h-9 text-xs font-bold">
            {isPending ? (
              <>
                <RefreshCw className="size-3.5 animate-spin" aria-hidden="true" />
                <span>Submitting...</span>
              </>
            ) : (
              'Submit for Approval'
            )}
          </Button>
        </form>
      )}

      {submissions.length > 0 ? (
        <div className="border-t border-border pt-3 space-y-2">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
            Submitted ({submissions.length})
          </h3>
          <div className="divide-y divide-border-soft rounded-lg border border-border bg-white">
            {submissions.map((sub) => (
              <div key={sub.id} className="px-2.5 py-2 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {sub.approvalStatus === 'approved' ? (
                      <CheckCircle2 className="size-3 text-emerald-700 shrink-0" aria-hidden="true" />
                    ) : sub.approvalStatus === 'rejected' ? (
                      <XCircle className="size-3 text-rose-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <Clock className="size-3 text-amber-700 shrink-0" aria-hidden="true" />
                    )}
                    <span className="truncate text-[11px] font-bold text-text-primary">
                      {sub.moduleCode} · {sub.seriesName}
                    </span>
                  </div>
                  <Badge variant={approvalBadgeVariant(sub.approvalStatus)}>
                    {approvalLabel(sub.approvalStatus)}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px] text-text-secondary">
                  <span>
                    <span className="font-mono font-semibold text-text-primary">{sub.knecIndexNumber}</span> ·{' '}
                    {outcomeLabel(sub.sittingOutcome)}
                    {sub.failedPaperCodes.length > 0 ? (
                      <span className="font-mono font-semibold text-amber-900">
                        {' '}({sub.failedPaperCodes.join(', ')})
                      </span>
                    ) : null}
                  </span>

                  {sub.approvalStatus === 'pending' ? (
                    <button
                      type="button"
                      disabled={isWithdrawing}
                      onClick={() => {
                        startWithdraw(async () => {
                          const res = await withdrawStudentKnecSubmissionAction({ submissionId: sub.id });
                          setWithdrawFeedback(res.message);
                        });
                      }}
                      className="inline-flex h-6 items-center gap-1 rounded border border-border bg-surface-subtle px-1.5 text-[10px] font-semibold text-slate-700 hover:bg-rose-50 hover:text-rose-800 hover:border-rose-200 disabled:opacity-50"
                    >
                      <Trash2 className="size-2.5" aria-hidden="true" />
                      <span>Withdraw</span>
                    </button>
                  ) : null}
                </div>

                {sub.reviewNotes ? (
                  <p className="text-[10px] text-text-muted">Note: {sub.reviewNotes}</p>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
