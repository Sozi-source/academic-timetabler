import { ArrowLeft, BarChart3, CheckCircle2, Eye, EyeOff, FileSpreadsheet, FileText, UsersRound } from 'lucide-react';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/ui/page-header';
import { DownloadAssessmentMarkbookButton } from '@/features/assessment/markbook-controls';
import { getAssessmentById, getAssessmentPopulation } from '@/features/assessment/queries';
import {
  toggleAssessmentExcludeFromAnalysisAction,
  unlockAssessmentMarkComponentAction,
} from '@/features/assessment/marks/actions';
import {
  getAssessmentCandidateMarks,
  getAssessmentMarkComponentSubmissions,
  getAssessmentResultCount,
} from '@/features/assessment/marks/queries';
import { AssessmentMarkbookViewTable } from '@/features/assessment/marks/assessment-markbook-view-table';
import { getCatOnBehalfStatus } from '@/features/assessment/marks/pending-submissions';
import { CopyMissingStudentsButton } from '@/features/assessment/marks/copy-missing-students-button';
import { SubmitCatOnBehalfButton } from '@/features/assessment/marks/submit-cat-on-behalf-button';
import { requireHodAccess } from '@/features/auth/authorization';

const ON_BEHALF_ERRORS: Record<string, string> = {
  'cat-already-submitted': 'CAT marks for this markbook were already submitted.',
  'no-saved-cat': 'There are no saved CAT marks to submit for this markbook.',
  'cat-submit-on-behalf': 'CAT marks could not be submitted on behalf of the trainer. Please try again.',
  'component-unlock': 'Could not unlock the submitted component. Please try again.',
  'exclude-update-failed': 'Could not update analysis exclusion setting. Please ensure database migrations are up to date.',
  locked: 'This markbook is finalized and can no longer be changed.',
};

export default async function AssessmentMarkWorkflowPage({
  params,
  searchParams,
}: {
  params: Promise<{ assessmentId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  await requireHodAccess();
  const { assessmentId } = await params;
  const query = await searchParams;
  const errorKey = typeof query.error === 'string' ? query.error : undefined;
  const errorDetail = typeof query.detail === 'string' ? query.detail.trim() : '';
  const baseOnBehalfError = errorKey ? ON_BEHALF_ERRORS[errorKey] : undefined;
  const onBehalfError = baseOnBehalfError
    ? errorDetail
      ? `${baseOnBehalfError} (${errorDetail})`
      : baseOnBehalfError
    : undefined;
  const submittedOnBehalf = query.cat_submitted_on_behalf === '1';
  const unlockedComponent = typeof query.component_unlocked === 'string' ? query.component_unlocked.trim() : '';
  const initialCohort = typeof query.cohortId === 'string' ? query.cohortId : undefined;
  const [assessment, population, resultCount, componentSubmissionState, marksByStudent, catOnBehalf] = await Promise.all([
    getAssessmentById(assessmentId),
    getAssessmentPopulation(assessmentId),
    getAssessmentResultCount(assessmentId),
    getAssessmentMarkComponentSubmissions(assessmentId),
    getAssessmentCandidateMarks(assessmentId),
    getCatOnBehalfStatus(assessmentId),
  ]);

  if (!assessment) notFound();

  const isComplete = Boolean(
    assessment.exam_marks_finalized_at || assessment.status === 'closed',
  );
  const excludedFromAnalysis = Boolean(
    (assessment as unknown as { exclude_from_analysis?: boolean | null }).exclude_from_analysis,
  );
  const marksSubmitted = Boolean(assessment.marks_submitted_at);
  const isDraft = !isComplete && !marksSubmitted && resultCount > 0;
  const unitName = assessment.unit?.name || 'Unit Markbook';
  const unitCode = assessment.unit?.code;
  const periodName = assessment.academic_period?.name ?? 'Academic period';

  // Distinct cohorts sharing this unit
  const distinctCohorts = Array.from(
    new Map(
      population
        .filter((r) => r.cohort?.id)
        .map((r) => [r.cohort!.id, r.cohort!.name || r.cohort!.code || 'Unnamed Cohort'])
    ).values()
  );

  return (
    <div className="space-y-3 pb-10">
      {/* Header */}
      <PageHeader
        title={unitName}
        titleClassName="text-slate-800 font-bold tracking-tight text-lg sm:text-xl"
        description={
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
            {unitCode ? (
              <span className="inline-flex items-center rounded-md border border-slate-200 bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700 shadow-2xs">
                {unitCode}
              </span>
            ) : null}
            <span className="text-slate-300">·</span>
            <span className="font-medium text-slate-600">{periodName}</span>
          </div>
        }
        icon={FileSpreadsheet}
        iconClassName="text-slate-500"
        context={
          <>
            <Badge variant="neutral">{population.length} Candidates</Badge>
            {distinctCohorts.length > 1 ? (
              <span title={distinctCohorts.join(', ')}>
                <Badge
                  variant="neutral"
                  className="cursor-help border-slate-300 bg-slate-50 font-medium text-slate-700"
                >
                  <UsersRound className="mr-1 size-3 text-slate-500" />
                  {distinctCohorts.length} Cohorts
                </Badge>
              </span>
            ) : null}
            {isComplete ? (
              <Badge variant="neutral" className="bg-slate-100 text-slate-800">
                Finalized
              </Badge>
            ) : marksSubmitted ? (
              <Badge variant="neutral" className="bg-green-50 text-green-800">
                Marks Submitted
              </Badge>
            ) : componentSubmissionState.submissions.length > 0 ? (
              <Badge variant="neutral" className="border border-emerald-200 bg-emerald-50 text-emerald-800">
                {componentSubmissionState.submissions.map((s) => s.component_key.toUpperCase()).filter((v, i, a) => a.indexOf(v) === i).join(', ')} Submitted ({resultCount})
              </Badge>
            ) : isDraft ? (
              <Badge variant="neutral" className="bg-slate-100 text-slate-700">
                In Progress ({resultCount})
              </Badge>
            ) : (
              <Badge variant="neutral" className="text-slate-400">
                Pending Marks
              </Badge>
            )}
          </>
        }
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Link
              href="/assessment"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <ArrowLeft className="size-3.5 text-slate-500" />
              <span>All Units</span>
            </Link>
            <Link
              href={`/assessment/analysis/${assessment.id}`}
              title="Unit Analysis"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <BarChart3 className="size-3.5 text-slate-500" />
              <span>Analysis</span>
            </Link>
            <Link
              href={`/assessment/reports?view=unit&unitId=${assessment.unit?.id ?? ''}`}
              title="Consolidated Reports"
              className="inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50"
            >
              <FileSpreadsheet className="size-3.5 text-slate-500" />
              <span>Reports</span>
            </Link>
            <DownloadAssessmentMarkbookButton
              assessmentId={assessment.id}
              unitName={assessment.unit?.name ?? 'Unit Marksheet'}
              disabled={population.length === 0}
              marksSubmitted={marksSubmitted || isComplete}
            />
            <form action={toggleAssessmentExcludeFromAnalysisAction} className="inline">
              <input type="hidden" name="assessmentId" value={assessment.id} />
              <input type="hidden" name="exclude" value={excludedFromAnalysis ? 'false' : 'true'} />
              <button
                type="submit"
                title={excludedFromAnalysis ? 'Include in Analysis' : 'Exclude from Analysis'}
                className={
                  excludedFromAnalysis
                    ? 'inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-300 bg-amber-50 px-2.5 text-xs font-semibold text-amber-900 shadow-2xs transition hover:bg-amber-100'
                    : 'inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition hover:bg-slate-50'
                }
              >
                {excludedFromAnalysis ? (
                  <>
                    <Eye className="size-3.5 text-amber-700" />
                    <span>Include</span>
                  </>
                ) : (
                  <>
                    <EyeOff className="size-3.5 text-slate-500" />
                    <span>Exclude</span>
                  </>
                )}
              </button>
            </form>
          </div>
        }
      />

      {excludedFromAnalysis ? (
        <section className="rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-2.5 text-xs font-medium text-amber-900">
          This markbook is currently <strong>excluded from CAT &amp; Exam analysis</strong> and consolidated period reports.
        </section>
      ) : null}

      {submittedOnBehalf ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          CAT marks were submitted on behalf of the trainer. Unentered students were recorded as AB.
        </section>
      ) : null}
      {unlockedComponent ? (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
          {unlockedComponent.toUpperCase()} marks were unlocked for editing.
        </section>
      ) : null}
      {onBehalfError ? (
        <section className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-800">
          {onBehalfError}
        </section>
      ) : null}

      {catOnBehalf.canSubmitOnBehalf && !isComplete ? (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <div>
            <h2 className="text-sm font-semibold text-amber-900">
              {catOnBehalf.missingCount > 0
                ? `${catOnBehalf.missingCount} student${catOnBehalf.missingCount === 1 ? '' : 's'} will be recorded absent — review?`
                : 'CAT marks ready to submit'}
            </h2>
            <p className="mt-0.5 text-xs text-amber-800">
              {catOnBehalf.trainerNames.length ? catOnBehalf.trainerNames.join(', ') : 'Trainer'} saved{' '}
              <strong>{catOnBehalf.enteredCount}/{catOnBehalf.rosterCount}</strong> CAT marks (not submitted).
            </p>
          </div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap sm:items-center">
            {catOnBehalf.missingCount > 0 ? (
              <>
                <Link
                  href={`/assessment/marks/${assessment.id}?status=cat-missing&component=cat`}
                  className="inline-flex min-h-11 sm:min-h-8 h-auto w-full sm:w-auto items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-white px-3 py-2 sm:py-1.5 text-xs font-semibold text-amber-900 shadow-2xs transition hover:bg-amber-100/70"
                >
                  View Missing ({catOnBehalf.missingCount})
                </Link>
                <CopyMissingStudentsButton
                  unitCode={unitCode ?? 'Unit'}
                  unitName={unitName}
                  missingStudents={catOnBehalf.missingStudents}
                />
              </>
            ) : null}
            <SubmitCatOnBehalfButton
              assessmentId={assessment.id}
              trainerLabel={catOnBehalf.trainerNames.length ? catOnBehalf.trainerNames.join(', ') : 'the trainer'}
              missingCount={catOnBehalf.missingCount}
            />
          </div>
        </section>
      ) : null}


      {/* Unified Summary Telemetry & Submitted Component Controls */}
      <section
        aria-label="Markbook overview"
        className="flex flex-col divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs lg:flex-row lg:items-stretch lg:divide-x lg:divide-y-0"
      >
        <div className="grid flex-1 grid-cols-1 divide-y divide-slate-200 sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-center gap-2.5 px-3.5 py-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <UsersRound className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Candidates
              </p>
              <p className="text-sm font-bold leading-tight text-slate-900 tabular-nums">
                {population.length} Registered
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3.5 py-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <CheckCircle2 className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Recorded Results
              </p>
              <p className="text-sm font-bold leading-tight text-slate-900 tabular-nums">
                {resultCount} / {population.length}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 px-3.5 py-2">
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
              <FileText className="size-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Markbook Mode
              </p>
              <p className="truncate text-sm font-bold leading-tight text-slate-900">
                Live Online Entry
              </p>
            </div>
          </div>
        </div>

        {componentSubmissionState.submissions.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50/70 px-3.5 py-2 lg:shrink-0 lg:justify-end">
            <div className="flex items-center gap-1.5">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Submitted
              </span>
              {!componentSubmissionState.canUnlock ? (
                <span className="rounded border border-slate-200 bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500">
                  Locked
                </span>
              ) : null}
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {Array.from(
                new Set(componentSubmissionState.submissions.map((submission) => submission.component_key)),
              ).map((componentKey) => {
                const componentLabel = componentKey.toUpperCase();
                return (
                  <div
                    key={componentKey}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white py-0.5 pl-2 pr-0.5 shadow-2xs"
                  >
                    <span className="text-[11px] font-bold text-slate-900">{componentLabel}</span>
                    <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 border border-emerald-200/70">
                      Submitted
                    </span>
                    <form action={unlockAssessmentMarkComponentAction} className="inline">
                      <input type="hidden" name="assessmentId" value={assessment.id} />
                      <input type="hidden" name="cohortId" value="all" />
                      <input type="hidden" name="component" value={componentKey} />
                      <button
                        type="submit"
                        disabled={!componentSubmissionState.canUnlock}
                        className="inline-flex h-6.5 cursor-pointer items-center justify-center rounded-md border border-amber-300 bg-amber-50 px-2 text-[11px] font-semibold text-amber-900 shadow-2xs transition hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        Unlock {componentLabel}
                      </button>
                    </form>
                  </div>
                );
              })}
            </div>
          </div>
        ) : null}
      </section>

      {/* Candidates Markbook Roster & Marks View */}
      <AssessmentMarkbookViewTable
        assessmentId={assessment.id}
        canEditMarks={!isComplete && !marksSubmitted}
        population={population}
        marksByStudent={marksByStudent}
        assessmentType={assessment.assessment_type}
        maxMark={assessment.max_mark ?? 100}
        passMark={assessment.pass_mark ?? 40}
        marksSubmitted={marksSubmitted}
        isComplete={isComplete}
        unitCode={assessment.unit?.code ?? 'Unit'}
        unitName={assessment.unit?.name ?? ''}
        periodName={assessment.academic_period?.name ?? ''}
        initialCohort={initialCohort}
        initialStatus={typeof query.status === 'string' ? query.status : undefined}
        initialView={typeof query.component === 'string' ? query.component : undefined}
      />
    </div>
  );
}
