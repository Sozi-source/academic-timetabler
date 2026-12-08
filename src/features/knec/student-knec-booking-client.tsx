'use client';

import Link from 'next/link';
import { useActionState, useId, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ClipboardList,
  Clock,
  Download,
  FileCheck2,
  FileEdit,
  Printer,
  RefreshCw,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';

import {
  submitStudentKnecBookingAction,
  type StudentKnecBookingActionState,
} from './student-actions';
import { getStudentNextBookableModules } from './domain';
import { calculateKnecBookingFee, formatKes } from './fee-calculator';
import { StudentKnecDetailsForm } from './student-knec-details-form';
import type {
  KnecBookingFormContext,
  KnecExamSeriesItem,
  StudentKnecDetailSubmission,
  StudentKnecSummary,
} from './types';
import { KnecBookingFormPreview } from './booking-form-preview';

interface StudentKnecBookingClientProps {
  summary: StudentKnecSummary;
  openSeries: KnecExamSeriesItem[];
  latestFormContext: KnecBookingFormContext | null;
  submissions?: StudentKnecDetailSubmission[];
}

const initialActionState: StudentKnecBookingActionState = {
  status: 'idle',
  message: null,
};

function moduleBadgeVariant(status: string) {
  if (status === 'completed') return 'success' as const;
  if (status === 'booked') return 'institutional' as const;
  if (status === 'resit') return 'warning' as const;
  return 'neutral' as const;
}

function moduleStatusLabel(status: string) {
  if (status === 'completed') return 'Completed';
  if (status === 'booked') return 'Booked';
  if (status === 'resit') return 'Resit Required';
  if (status === 'exempt') return 'Exempt';
  return 'Pending';
}

function bookingStatusBadge(status: string) {
  if (status === 'results_recorded' || status === 'registered_knec' || status === 'hod_cleared') {
    return 'success' as const;
  }
  if (status === 'submitted' || status === 'sat') return 'institutional' as const;
  if (status === 'cancelled') return 'danger' as const;
  return 'neutral' as const;
}

function bookingStatusLabel(status: string) {
  switch (status) {
    case 'submitted':
      return 'Submitted · Print for Signoff';
    case 'hod_cleared':
      return 'HOD Cleared';
    case 'registered_knec':
      return 'Registered with KNEC';
    case 'sat':
      return 'Sat Examination';
    case 'results_recorded':
      return 'Results Recorded';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function StudentKnecBookingClient({
  summary,
  openSeries,
  latestFormContext,
  submissions = [],
}: StudentKnecBookingClientProps) {
  const formHeadingId = useId();
  const seriesSelectId = useId();

  const [leftTab, setLeftTab] = useState<'book' | 'update'>('book');
  const pendingSubmissions = useMemo(
    () => submissions.filter((s) => s.approvalStatus === 'pending'),
    [submissions],
  );
  const pendingByModuleId = useMemo(
    () => new Set(pendingSubmissions.map((s) => s.moduleId)),
    [pendingSubmissions],
  );

  const [state, formAction, isPending] = useActionState(
    submitStudentKnecBookingAction,
    initialActionState,
  );

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>(openSeries[0]?.id ?? '');

  const activeSelectedSeries = useMemo(
    () => openSeries.find((s) => s.id === selectedSeriesId) ?? openSeries[0] ?? null,
    [openSeries, selectedSeriesId],
  );

  const existingOpenBooking = useMemo(
    () =>
      activeSelectedSeries
        ? summary.bookings.find((b) => b.seriesId === activeSelectedSeries.id && b.bookingStatus !== 'cancelled')
        : undefined,
    [activeSelectedSeries, summary.bookings],
  );

  const bookableModules = useMemo(() => {
    const existingModIds = new Set(
      (existingOpenBooking?.papers ?? [])
        .filter((p) => p.paperStatus !== 'cancelled')
        .map((p) => p.moduleId),
    );
    return getStudentNextBookableModules(summary.modules, existingModIds);
  }, [existingOpenBooking, summary.modules]);

  const [selectedPapers, setSelectedPapers] = useState<string[]>(() => {
    const firstModIds = new Set(
      (
        summary.bookings.find(
          (b) => b.seriesId === (openSeries[0]?.id ?? '') && b.bookingStatus !== 'cancelled',
        )?.papers ?? []
      )
        .filter((p) => p.paperStatus !== 'cancelled')
        .map((p) => p.moduleId),
    );
    const nextMod = getStudentNextBookableModules(summary.modules, firstModIds)[0];
    if (!nextMod) return [];
    if (nextMod.status === 'resit' && nextMod.resitPaperCodes.length > 0) {
      return [...nextMod.resitPaperCodes];
    }
    return nextMod.module.papers.map((p) => p.paperCode);
  });
  const printableBookings = useMemo(
    () =>
      summary.bookings.filter(
        (b) => b.bookingStatus !== 'cancelled' && b.bookingType !== 'historical',
      ),
    [summary.bookings],
  );

  const [previewBookingId, setPreviewBookingId] = useState<string>(
    latestFormContext?.booking.id ?? printableBookings[0]?.id ?? '',
  );

  const activePreviewContext = useMemo<KnecBookingFormContext | null>(() => {
    const activeList = printableBookings;
    const chosen =
      activeList.find((b) => b.id === previewBookingId) ??
      (latestFormContext?.booking && latestFormContext.booking.bookingType !== 'historical'
        ? latestFormContext.booking
        : undefined) ??
      activeList[0];
    if (!chosen) return null;

    const moduleMeta = new Map(
      summary.modules.map((m) => [
        m.module.id,
        { code: m.module.moduleCode, title: m.module.title, order: m.module.sequenceOrder },
      ]),
    );
    const grouped = new Map<
      string,
      {
        moduleCode: string;
        moduleTitle: string;
        order: number;
        papers: Array<{
          paperCode: string;
          paperName: string;
          isResit: boolean;
          paperStatus: typeof chosen.papers[number]['paperStatus'];
        }>;
      }
    >();

    for (const p of chosen.papers) {
      if (p.paperStatus === 'cancelled') continue;
      const meta = moduleMeta.get(p.moduleId);
      const code = meta?.code ?? p.moduleCode;
      const group = grouped.get(code) ?? {
        moduleCode: code,
        moduleTitle: meta?.title ?? `Module ${code}`,
        order: meta?.order ?? 99,
        papers: [],
      };
      group.papers.push({
        paperCode: p.paperCode,
        paperName: p.paperName,
        isResit: p.isResit,
        paperStatus: p.paperStatus,
      });
      grouped.set(code, group);
    }

    return {
      student: {
        id: summary.studentId,
        fullName: summary.fullName,
        admissionNumber: summary.admissionNumber,
        programmeCode: summary.programmeCode,
        programmeName: summary.programmeName,
        equivalentTrackLabel: summary.equivalentTrackLabel,
        departmentName: summary.departmentName,
        cohortName: summary.cohortName,
        knecIndexNumber: chosen.knecIndexNumber ?? summary.knecIndexNumber,
      },
      booking: chosen,
      modulesSummary: Array.from(grouped.values()).sort((a, b) => a.order - b.order),
    };
  }, [latestFormContext, previewBookingId, printableBookings, summary]);

  const isLockedSeriesBooking = Boolean(
    existingOpenBooking &&
      ['hod_cleared', 'registered_knec', 'sat', 'results_recorded'].includes(
        existingOpenBooking.bookingStatus,
      ),
  );

  const missingProfileFields = summary.missingProfileFields ?? [];
  const moduleOnePaperCodes = useMemo(
    () =>
      new Set(
        summary.modules
          .filter((m) => m.module.moduleNumber === 1)
          .flatMap((m) => m.module.papers.map((p) => p.paperCode)),
      ),
    [summary.modules],
  );
  const hasSelectedModuleOne = useMemo(
    () => selectedPapers.some((code) => moduleOnePaperCodes.has(code)),
    [moduleOnePaperCodes, selectedPapers],
  );
  const isBlockedByMissingProfile = hasSelectedModuleOne && missingProfileFields.length > 0;

  const estimatedFee = useMemo(() => {
    const selectedSet = new Set(selectedPapers);
    const papers = summary.modules.flatMap((modItem) =>
      modItem.module.papers
        .filter((paper) => selectedSet.has(paper.paperCode))
        .map((paper) => ({
          moduleCode: modItem.module.moduleCode,
          paperCode: paper.paperCode,
          paperName: paper.paperName,
          paperType: paper.paperType,
          isResit:
            modItem.status === 'resit' ||
            modItem.resitPaperCodes.includes(paper.paperCode),
        })),
    );
    return calculateKnecBookingFee({
      programmeCode: summary.programmeCode,
      papers,
    });
  }, [selectedPapers, summary.modules, summary.programmeCode]);

  function togglePaper(code: string) {
    setSelectedPapers((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  }

  function selectWholeModule(modulePapers: string[]) {
    setSelectedPapers((prev) => {
      const allSelected = modulePapers.every((c) => prev.includes(c));
      if (allSelected) {
        return prev.filter((c) => !modulePapers.includes(c));
      }
      return Array.from(new Set([...prev, ...modulePapers]));
    });
  }

  return (
    <div className="space-y-6">
      {/* Header Overview */}
      <Card className="p-4 sm:p-5 border-border shadow-2xs print:hidden">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
          <div className="flex items-start gap-3">
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
              <Award className="size-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-base font-extrabold text-text-primary">
                KNEC Examination Booking &amp; Progress
              </h1>
              <p className="text-xs text-text-muted mt-0.5">{summary.equivalentTrackLabel}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={summary.overallStatus === 'completed' ? 'success' : 'institutional'}>
              {summary.completedCount} / {summary.requiredCount} Modules Completed ({summary.completionPercent}%)
            </Badge>
            {summary.knecIndexNumber ? (
              <Badge variant="neutral">KNEC Index: {summary.knecIndexNumber}</Badge>
            ) : null}
          </div>
        </div>

        {/* Module Roadmap Strip */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {summary.modules.map((item) => (
            <div
              key={item.module.id}
              className="rounded-xl border border-border bg-surface-subtle/60 p-3 flex flex-col justify-between gap-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs font-extrabold text-text-primary">{item.module.moduleCode}</p>
                  <p className="text-[11px] text-text-muted line-clamp-2 mt-0.5">{item.module.title}</p>
                </div>
                <Badge variant={moduleBadgeVariant(item.status)}>
                  {moduleStatusLabel(item.status)}
                </Badge>
              </div>
              <div className="text-[11px] text-text-secondary">
                {pendingByModuleId.has(item.module.id) ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-amber-700 mb-0.5">
                    <Clock className="size-3" aria-hidden="true" />
                    <span>Update pending HOD approval</span>
                  </span>
                ) : null}
                {item.module.requirementRole === 'prerequisite_cert' ? (
                  <span className="font-semibold text-amber-700 block">Certificate Prerequisite</span>
                ) : item.module.requirementRole === 'transition_core' ? (
                  <span className="font-semibold text-primary block">Diploma Transition Core</span>
                ) : null}
                {item.status === 'resit' && item.resitPaperCodes.length > 0 ? (
                  <span className="font-semibold text-amber-800">
                    Resit papers: {item.resitPaperCodes.join(', ')}
                  </span>
                ) : item.activeSeriesName ? (
                  <span>Booked for {item.activeSeriesName}</span>
                ) : item.completedSeriesName ? (
                  <span>Passed in {item.completedSeriesName}</span>
                ) : (
                  <span>{item.module.papers.length} examination papers</span>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {missingProfileFields.length > 0 ? (
        <Card className="border-amber-300 bg-amber-50/90 p-3.5 shadow-2xs print:hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-700" aria-hidden="true" />
              <div className="space-y-0.5">
                <h2 className="text-xs font-bold text-amber-950">
                  Module I Biodata Required
                </h2>
                <p className="text-xs text-amber-900">
                  Complete in Profile: <strong>{missingProfileFields.join(', ')}</strong>.
                </p>
              </div>
            </div>
            <Link
              href="/student/profile"
              className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-amber-900 px-3 text-xs font-bold text-white transition hover:bg-amber-950"
            >
              Update Profile
            </Link>
          </div>
        </Card>
      ) : null}

      {/* Main Layout: Left Booking / Update Panel, Right History + Clearance PDF */}
      <div className="xl:grid xl:grid-cols-12 xl:gap-6 space-y-6 xl:space-y-0">
        {/* Booking & Update Details Panel */}
        <div className="xl:col-span-5 print:hidden space-y-4">
          <Card className="p-4 sm:p-5 border-border shadow-2xs space-y-4">
            <div
              role="tablist"
              aria-label="KNEC student actions"
              className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === 'book'}
                onClick={() => setLeftTab('book')}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition ${
                  leftTab === 'book'
                    ? 'bg-white text-text-primary shadow-2xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <ClipboardList className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Book Exam</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={leftTab === 'update'}
                onClick={() => setLeftTab('update')}
                className={`inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition ${
                  leftTab === 'update'
                    ? 'bg-white text-text-primary shadow-2xs'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                <FileEdit className="size-3.5 shrink-0" aria-hidden="true" />
                <span>Update Details</span>
                {pendingSubmissions.length > 0 ? (
                  <span className="inline-flex size-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-extrabold text-white">
                    {pendingSubmissions.length}
                  </span>
                ) : null}
              </button>
            </div>

            {leftTab === 'update' ? (
              <StudentKnecDetailsForm summary={summary} submissions={submissions} />
            ) : (
              <div>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/20 bg-primary-soft/40 px-3 py-2">
                  <p className="text-[11px] text-text-secondary">
                    Already sat a KNEC module or have referred papers?
                  </p>
                  <button
                    type="button"
                    onClick={() => setLeftTab('update')}
                    className="text-[11px] font-bold text-primary hover:underline"
                  >
                    Update KNEC Details &rarr;
                  </button>
                </div>

                <h2 id={formHeadingId} className="text-sm font-bold text-text-primary flex items-center gap-2">
                  <ClipboardList className="size-4 text-primary" aria-hidden="true" />
                  <span>Book Exam Series</span>
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Select a series and papers.
                </p>

            {openSeries.length === 0 ? (
              <div className="mt-4">
                <EmptyState
                  icon={ClipboardList}
                  title="No open exam series"
                  description="Booking is currently closed."
                />
              </div>
            ) : bookableModules.length === 0 ? (
              <div className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-900 flex items-start gap-2.5">
                <CheckCircle2 className="size-4 shrink-0 text-emerald-700 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-bold">
                    {summary.overallStatus === 'completed'
                      ? 'All required KNEC modules completed'
                      : 'Next KNEC module already booked'}
                  </p>
                  <p className="mt-0.5 text-emerald-800">
                    {summary.overallStatus === 'completed'
                      ? `Completed for ${summary.programmeName}.`
                      : 'Wait for current series results before booking the next module.'}
                  </p>
                </div>
              </div>
            ) : (
              <form
                action={formAction}
                aria-labelledby={formHeadingId}
                className="mt-4 space-y-4"
              >
                <div className="space-y-1">
                  <label htmlFor={seriesSelectId} className="block text-xs font-bold text-text-primary">
                    KNEC Exam Series <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id={seriesSelectId}
                    name="seriesId"
                    required
                    value={selectedSeriesId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setSelectedSeriesId(nextId);
                      const nextBooking = summary.bookings.find(
                        (b) => b.seriesId === nextId && b.bookingStatus !== 'cancelled',
                      );
                      const nextModIds = new Set(
                        (nextBooking?.papers ?? [])
                          .filter((p) => p.paperStatus !== 'cancelled')
                          .map((p) => p.moduleId),
                      );
                      const mod = getStudentNextBookableModules(summary.modules, nextModIds)[0];
                      if (!mod) {
                        setSelectedPapers([]);
                      } else if (nextBooking && nextBooking.papers.length > 0) {
                        setSelectedPapers(
                          nextBooking.papers
                            .filter((p) => p.paperStatus !== 'cancelled')
                            .map((p) => p.paperCode),
                        );
                      } else if (mod.status === 'resit' && mod.resitPaperCodes.length > 0) {
                        setSelectedPapers([...mod.resitPaperCodes]);
                      } else {
                        setSelectedPapers(mod.module.papers.map((p) => p.paperCode));
                      }
                    }}
                    className="h-11 w-full rounded-lg border border-border bg-white px-3 text-sm text-text-primary focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    {openSeries.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.seriesName} ({s.seriesCode})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-lg border border-border bg-surface-subtle/60 px-3 py-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                    KNEC Index No.
                  </span>
                  <span className="text-xs font-mono font-bold text-text-primary">
                    {summary.knecIndexNumber ?? 'Pending assignment'}
                  </span>
                </div>

                <fieldset className="space-y-3 rounded-xl border border-border p-3 bg-surface-subtle/40">
                  <legend className="px-1.5 text-xs font-bold text-text-primary">
                    Select Modules &amp; Papers to Sit <span aria-hidden="true">*</span>
                  </legend>

                  {bookableModules.map((modItem) => {
                    const modPaperCodes = modItem.module.papers.map((p) => p.paperCode);
                    const allSelected =
                      modPaperCodes.length > 0 && modPaperCodes.every((c) => selectedPapers.includes(c));
                    return (
                      <div
                        key={modItem.module.id}
                        className="rounded-lg border border-border bg-white p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-soft pb-2">
                          <div>
                            <p className="text-xs font-extrabold text-text-primary">
                              {modItem.module.moduleCode} · {modItem.module.title}
                            </p>
                            <p className="text-[11px] text-text-muted">
                              Status: {moduleStatusLabel(modItem.status)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => selectWholeModule(modPaperCodes)}
                            className="inline-flex h-8 items-center rounded-md border border-border bg-surface-subtle px-2.5 text-[11px] font-bold text-text-primary hover:bg-primary-soft hover:text-primary"
                          >
                            {allSelected ? 'Clear Module' : 'Select All Papers'}
                          </button>
                        </div>

                        <div className="space-y-1.5">
                          {modItem.module.papers.map((paper) => {
                            const checkboxId = `paper-${paper.paperCode.replace(/[^a-zA-Z0-9]/g, '-')}`;
                            const isChecked = selectedPapers.includes(paper.paperCode);
                            const isSuggestedResit = modItem.resitPaperCodes.includes(paper.paperCode);
                            return (
                              <div key={paper.id} className="flex items-start gap-2.5 py-0.5">
                                <input
                                  id={checkboxId}
                                  type="checkbox"
                                  name="paperCodes"
                                  value={paper.paperCode}
                                  checked={isChecked}
                                  onChange={() => togglePaper(paper.paperCode)}
                                  className="mt-0.5 size-4 shrink-0 rounded border-slate-400 accent-[#0b4f4a]"
                                />
                                <label
                                  htmlFor={checkboxId}
                                  className="text-xs text-text-primary leading-snug cursor-pointer flex-1"
                                >
                                  <span className="font-mono font-bold">{paper.paperCode}</span>{' '}
                                  <span>{paper.paperName}</span>
                                  {isSuggestedResit ? (
                                    <span className="ml-1.5 inline-block rounded bg-amber-100 px-1.5 py-0.2 text-[10px] font-bold text-amber-900">
                                      Resit
                                    </span>
                                  ) : null}
                                </label>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </fieldset>

                {estimatedFee.paperCount > 0 ? (
                  <div className="rounded-lg border border-border bg-surface-subtle/60 px-3 py-2.5 flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted">
                      Advised KNEC Fee
                    </span>
                    <span className="shrink-0 text-sm font-extrabold font-mono text-text-primary">
                      {formatKes(estimatedFee.totalFee)}
                    </span>
                  </div>
                ) : null}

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
                </div>

                {isLockedSeriesBooking ? (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Booking locked ({existingOpenBooking?.bookingStatus.replace('_', ' ')}).
                  </p>
                ) : isBlockedByMissingProfile ? (
                  <div className="space-y-2">
                    <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-900">
                      Missing profile fields: {missingProfileFields.join(', ')}.
                    </p>
                    <Link
                      href="/student/profile"
                      className="inline-flex h-10 w-full items-center justify-center rounded-lg bg-primary px-4 text-xs font-bold text-white transition hover:bg-primary/90"
                    >
                      Update Profile
                    </Link>
                  </div>
                ) : (
                  <Button type="submit" disabled={isPending} className="w-full h-11 font-bold">
                    {isPending ? (
                      <>
                        <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
                        <span>Submitting...</span>
                      </>
                    ) : existingOpenBooking ? (
                      'Update Booking'
                    ) : (
                      'Submit Booking'
                    )}
                  </Button>
                )}
              </form>
            )}
              </div>
            )}
          </Card>
        </div>

        {/* Right Column: Printable Clearance Form Preview */}
        <div className="xl:col-span-7 space-y-3">
          {activePreviewContext ? (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-text-muted">
                    Clearance Form ({activePreviewContext.booking.seriesName})
                  </h2>
                  <Badge variant={bookingStatusBadge(activePreviewContext.booking.bookingStatus)}>
                    {bookingStatusLabel(activePreviewContext.booking.bookingStatus)}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={`/api/student/knec/form?bookingId=${encodeURIComponent(activePreviewContext.booking.id)}`}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-white shadow-xs hover:bg-primary/90"
                  >
                    <Download className="size-3.5" aria-hidden="true" />
                    <span>Download PDF</span>
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-text-primary hover:bg-surface-subtle"
                  >
                    <Printer className="size-3.5" aria-hidden="true" />
                    <span>Print</span>
                  </button>
                </div>
              </div>

              {printableBookings.length > 1 ? (
                <div className="flex flex-wrap items-center gap-1.5 print:hidden">
                  {printableBookings
                    .map((booking) => {
                      const isActive = booking.id === activePreviewContext.booking.id;
                      return (
                        <button
                          key={booking.id}
                          type="button"
                          onClick={() => setPreviewBookingId(booking.id)}
                          className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition ${
                            isActive
                              ? 'border-primary bg-primary-soft text-primary-deep'
                              : 'border-border bg-white text-text-secondary hover:bg-surface-subtle'
                          }`}
                        >
                          <span>{booking.seriesName}</span>
                        </button>
                      );
                    })}
                </div>
              ) : null}

              <div className="overflow-x-auto rounded-xl border border-border bg-slate-100 p-3 print:border-0 print:bg-white print:p-0">
                <KnecBookingFormPreview context={activePreviewContext} />
              </div>
            </div>
          ) : (
            <Card className="p-4 sm:p-5 border-border shadow-2xs print:hidden">
              <EmptyState
                icon={FileCheck2}
                title="No bookings yet"
                description="Submit a booking to generate a clearance form."
              />
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
