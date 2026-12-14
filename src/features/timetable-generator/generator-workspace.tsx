'use client';

import {
  AlertTriangle,
  CalendarCheck2,
  LoaderCircle,
  Lock,
  LockOpen,
  RefreshCw,
  Save,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Badge,
} from '@/components/ui/badge';
import {
  Button,
} from '@/components/ui/button';
import {
  FormStatusMessage,
} from '@/components/ui/form-status-message';
import {
  NativeConfirmDialog,
} from '@/components/ui/native-confirm-dialog';
import { isTimetableMutationAllowedStatus } from '@/features/academic-periods/selection';

import {
  applyTrainerExchangeAction,
  clearTimetableHistoryAction,
  generateTimetablePreviewAction,
  returnTimetableToEditableDraftAction,
  saveGeneratedTimetableDraftAction,
} from './actions';
import {
  GeneratorConflictList,
  GeneratorUnscheduledList,
} from './generator-issues';
import {
  GeneratorMasterGrid,
} from './generator-master-grid';
import {
  GeneratorReadiness,
} from './generator-readiness';
import {
  GeneratorSessionTable,
} from './generator-session-table';
import {
  GeneratorStatistics,
} from './generator-statistics';
import {
  initialGeneratorActionState,
  initialGeneratorDraftLifecycleActionState,
  initialGeneratorExchangeActionState,
  initialGeneratorPersistActionState,
  initialGeneratorResetActionState,
  type GeneratorProtectedTimetableSummary,
  type TimetableGenerationRunSummary,
} from './server-types';

export interface GeneratorAcademicPeriodOption {
  id: string;
  code: string;
  name: string;
  status: string;
  startsOn?: string;
  endsOn?: string;
}

type ConfirmIntent = 'generate' | 'save' | 'clear' | null;

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

function formatPeriodDates(startsOn?: string, endsOn?: string): string | null {
  if (!startsOn || !endsOn) return null;
  const start = new Date(`${startsOn}T00:00:00.000Z`);
  const end = new Date(`${endsOn}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return null;
  return `${dateFormatter.format(start)} – ${dateFormatter.format(end)}`;
}

export function GeneratorWorkspace({
  workingPeriod,
  latestRun = null,
  protectedTimetable = null,
}: {
  workingPeriod: GeneratorAcademicPeriodOption | null;
  latestRun?: TimetableGenerationRunSummary | null;
  protectedTimetable?: GeneratorProtectedTimetableSummary | null;
}) {
  const [
    state,
    formAction,
    pending,
  ] = useActionState(
    generateTimetablePreviewAction,
    initialGeneratorActionState,
  );

  const [
    persistState,
    persistAction,
    persistPending,
  ] = useActionState(
    saveGeneratedTimetableDraftAction,
    initialGeneratorPersistActionState,
  );

  const [
    resetState,
    resetAction,
    resetPending,
  ] = useActionState(
    clearTimetableHistoryAction,
    initialGeneratorResetActionState,
  );

  const [
    exchangeState,
    exchangeAction,
    exchangePending,
  ] = useActionState(
    applyTrainerExchangeAction,
    initialGeneratorExchangeActionState,
  );

  const [
    draftLifecycleState,
    draftLifecycleAction,
    draftLifecyclePending,
  ] = useActionState(
    returnTimetableToEditableDraftAction,
    initialGeneratorDraftLifecycleActionState,
  );

  const rawPreview = exchangeState.preview &&
    (
      !state.preview ||
      exchangeState.preview.generatedAt >= state.preview.generatedAt
    )
    ? exchangeState.preview
    : state.preview;
  const preview =
    rawPreview && workingPeriod && rawPreview.academicPeriod.id === workingPeriod.id
      ? rawPreview
      : undefined;
  const isReadOnlyPeriod = Boolean(
    workingPeriod && !isTimetableMutationAllowedStatus(workingPeriod.status),
  );
  const workingPeriodId = workingPeriod?.id ?? '';
  const periodDates = formatPeriodDates(workingPeriod?.startsOn, workingPeriod?.endsOn);
  const draftLifecycleAppliesToPreview =
    draftLifecycleState.academicPeriodId ===
      preview?.academicPeriod.id;
  const draftLifecycleStatus = draftLifecycleAppliesToPreview
    ? draftLifecycleState.status
    : 'idle';
  const draftLifecycleMessage = draftLifecycleAppliesToPreview
    ? draftLifecycleState.message
    : null;
  const exchangeStateAppliesToPreview =
    exchangeState.academicPeriodId ===
      preview?.academicPeriod.id;
  const exchangeRequiresTimetableReopen =
    exchangeStateAppliesToPreview &&
      exchangeState.requiresTimetableReopen === true;
  const exchangeMessage = exchangeStateAppliesToPreview
    ? exchangeState.message
    : null;
  const exchangeStatusRef = useRef<HTMLDivElement>(null);
  const generateFormRef = useRef<HTMLFormElement>(null);
  const persistFormRef = useRef<HTMLFormElement>(null);
  const resetFormRef = useRef<HTMLFormElement>(null);
  const [overwriteExisting, setOverwriteExisting] = useState(true);
  const [autoAssignRooms, setAutoAssignRooms] = useState(true);
  const [confirmClearChecked, setConfirmClearChecked] = useState(false);
  const [confirmIntent, setConfirmIntent] = useState<ConfirmIntent>(null);

  function executeConfirmedIntent() {
    const intent = confirmIntent;
    setConfirmIntent(null);

    if (intent === 'generate' && generateFormRef.current) {
      const formData = new FormData(generateFormRef.current);
      startTransition(() => {
        formAction(formData);
      });
    } else if (intent === 'save' && persistFormRef.current) {
      const formData = new FormData(persistFormRef.current);
      startTransition(() => {
        persistAction(formData);
      });
    } else if (intent === 'clear' && resetFormRef.current) {
      const formData = new FormData(resetFormRef.current);
      startTransition(() => {
        resetAction(formData);
      });
    }
  }

  useEffect(() => {
    if (!exchangeState.message) {
      return;
    }

    exchangeStatusRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
    exchangeStatusRef.current?.focus({
      preventScroll: true,
    });
  }, [
    exchangeState.message,
    exchangeState.partnerTeachingAllocationId,
    exchangeState.status,
    exchangeState.targetSessionNumber,
    exchangeState.targetTeachingAllocationId,
  ]);

  if (!workingPeriod) {
    return (
      <section className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-warning-surface text-warning">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 font-semibold text-text-primary">
          No Working Semester selected
        </h2>
        <p className="mx-auto mt-1 max-w-md text-sm text-text-muted">
          Create or select an active or planned Academic Period from the header switcher before generating a timetable.
        </p>
      </section>
    );
  }

  return (
    <div className="space-y-8">
      {isReadOnlyPeriod ? (
        <section
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-sky-300 bg-sky-50 px-5 py-4 text-sm text-sky-950"
        >
          <Lock className="mt-0.5 size-5 shrink-0 text-sky-700" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              {workingPeriod.code} ({workingPeriod.name}) is {workingPeriod.status}
            </p>
            <p className="mt-0.5 text-xs text-sky-900">
              Closed and archived semesters are read-only. Switch to an active or planned Working Semester in the header to generate, edit, or clear timetables.
            </p>
          </div>
        </section>
      ) : null}

      {latestRun ? (
        <section className="rounded-2xl border border-border bg-surface px-5 py-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-text-muted">Latest saved generation</p>
              <p className="mt-1 text-sm font-semibold text-text-primary">
                {latestRun.scheduledSessionCount} sessions · {latestRun.lockedSessionCount} locked · {latestRun.unscheduledSessionCount} unresolved
              </p>
            </div>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold capitalize text-primary">
              {latestRun.status.replaceAll('_', ' ')}
            </span>
          </div>
          <p className="mt-2 text-xs text-text-muted">Saved {new Date(latestRun.createdAt).toLocaleString()}.</p>
        </section>
      ) : null}

      <form
        ref={generateFormRef}
        action={formAction}
        className="rounded-2xl border border-border bg-surface p-5 shadow-sm"
      >
        <input type="hidden" name="academicPeriodId" value={workingPeriodId} />
        <input type="hidden" name="expectedWorkingPeriodId" value={workingPeriodId} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-[0.14em] text-text-muted">
                Target Semester (Locked)
              </span>
              <Badge
                variant={
                  workingPeriod.status === 'active'
                    ? 'success'
                    : workingPeriod.status === 'planned'
                      ? 'warning'
                      : 'neutral'
                }
                dot={workingPeriod.status === 'active'}
              >
                {workingPeriod.status === 'active'
                  ? 'Live semester'
                  : workingPeriod.status === 'planned'
                    ? 'Planned semester'
                    : workingPeriod.status}
              </Badge>
              {protectedTimetable ? (
                <Badge variant="warning">
                  v{protectedTimetable.versionNumber} {protectedTimetable.status.replaceAll('_', ' ')}
                </Badge>
              ) : null}
            </div>

            <div className="rounded-xl border border-border bg-surface-subtle px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-text-primary">
                  {workingPeriod.code} — {workingPeriod.name}
                </p>
                {periodDates ? (
                  <span className="text-xs font-medium text-text-muted">
                    {periodDates}
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-xs text-text-muted">
                Generation is locked to your active Working Semester. To target another semester, switch it in the top header bar.
              </p>
            </div>

            {state.fieldErrors
              ?.academicPeriodId?.map(
                (error) => (
                  <p
                    key={error}
                    className="text-sm text-danger"
                  >
                    {error}
                  </p>
                ),
              )}
          </div>

          <Button
            type="button"
            size="lg"
            disabled={pending || isReadOnlyPeriod}
            onClick={() => setConfirmIntent('generate')}
            leadingIcon={
              pending ? (
                <LoaderCircle
                  className="size-4 animate-spin"
                  aria-hidden="true"
                />
              ) : preview ? (
                <RefreshCw
                  className="size-4"
                  aria-hidden="true"
                />
              ) : (
                <Sparkles
                  className="size-4"
                  aria-hidden="true"
                />
              )
            }
          >
            {pending
              ? 'Generating preview'
              : preview
                ? 'Regenerate preview'
                : 'Generate preview'}
          </Button>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3">
            <input
              type="checkbox"
              name="overwriteExisting"
              checked={overwriteExisting}
              onChange={(event) => setOverwriteExisting(event.target.checked)}
              disabled={pending || isReadOnlyPeriod}
              className="mt-1 size-4 rounded border-border-strong"
            />

            <span>
              <span className="block text-sm font-semibold text-text-primary">
                Replace existing editable sessions
              </span>
              <span className="mt-0.5 block text-xs text-text-muted">
                Uncheck when adding newly hired external trainers to a partial timetable so existing scheduled classes stay in place.
              </span>
            </span>
          </label>

          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-surface-subtle px-4 py-3">
            <input
              type="checkbox"
              name="autoAssignRooms"
              checked={autoAssignRooms}
              onChange={(event) => setAutoAssignRooms(event.target.checked)}
              disabled={pending || isReadOnlyPeriod}
              className="mt-1 size-4 rounded border-border-strong"
            />

            <span>
              <span className="block text-sm font-semibold text-text-primary">
                Auto-assign fitting rooms
              </span>
              <span className="mt-0.5 block text-xs text-text-muted">
                Automatically picks capacity-fitting active rooms matching preferred room type when no preferred room is pinned.
              </span>
            </span>
          </label>
        </div>
      </form>

      <section className="rounded-2xl border border-danger/30 bg-danger-surface p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-danger">Clean timetable reset</p>
            <h2 className="mt-1 font-semibold text-text-primary">
              Remove saved timetable and previous history for {workingPeriod.code}
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-text-secondary">
              Clears sessions, generation history, editor changes, conflict reviews, exchanges and publication versions for {workingPeriod.code} ({workingPeriod.name}). Allocations and master setup remain unchanged.
            </p>
          </div>
          <form ref={resetFormRef} action={resetAction} className="space-y-3">
            <input type="hidden" name="academicPeriodId" value={workingPeriodId} />
            <input type="hidden" name="expectedWorkingPeriodId" value={workingPeriodId} />
            <label className="flex items-center gap-2 text-xs font-medium text-danger">
              <input
                type="checkbox"
                name="confirmReset"
                value="CLEAR"
                checked={confirmClearChecked}
                onChange={(event) => setConfirmClearChecked(event.target.checked)}
                disabled={resetPending || isReadOnlyPeriod}
                required
              />
              I understand previous timetable history for {workingPeriod.code} will be deleted
            </label>
            <Button
              type="button"
              variant="outline"
              className="border-danger/40 text-danger hover:bg-danger-surface"
              disabled={resetPending || isReadOnlyPeriod || !confirmClearChecked}
              onClick={() => setConfirmIntent('clear')}
              leadingIcon={<Trash2 className="size-4" />}
            >
              {resetPending ? 'Clearing timetable' : 'Clear timetable history'}
            </Button>
          </form>
        </div>
        {resetState.message ? (
          <div className="mt-4">
            <FormStatusMessage status={resetState.status === 'success' ? 'success' : 'error'} title={resetState.status === 'success' ? 'Timetable cleared' : 'Timetable not cleared'} message={resetState.message} />
          </div>
        ) : null}
      </section>

      {state.message ? (
        <FormStatusMessage
          status={
            state.status === 'success'
              ? 'success'
              : 'error'
          }
          message={state.message}
        />
      ) : null}


      {persistState.message ? (
        <FormStatusMessage
          status={persistState.status === 'success' ? 'success' : 'error'}
          message={persistState.message}
        />
      ) : null}

      {!preview ? (
        <section className="rounded-2xl border border-dashed border-border-strong bg-surface px-6 py-14 text-center">
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
            <CalendarCheck2
              className="size-6"
              aria-hidden="true"
            />
          </div>

          <h2 className="mt-4 font-semibold text-text-primary">
            Generate the first timetable preview
          </h2>

        </section>
      ) : (
        <div className="space-y-8">
          <GeneratorReadiness
            preview={preview}
          />

          <GeneratorStatistics
            preview={preview}
          />

          {preview.protectedTimetable ||
          exchangeRequiresTimetableReopen ||
          draftLifecycleMessage ? (
            <section className="rounded-2xl border border-warning-border bg-warning-surface p-5">
              <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.14em] text-warning">
                    Timetable editing status
                  </p>
                  <h2 className="mt-1 font-semibold text-text-primary">
                    {draftLifecycleStatus === 'success'
                      ? 'Timetable is editable'
                      : 'Return timetable to draft before making changes'}
                  </h2>
                  <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                    {draftLifecycleStatus === 'success'
                      ? 'The lifecycle step is complete. You can now apply the recommended trainer exchange.'
                      : preview.protectedTimetable
                        ? `Version ${preview.protectedTimetable.versionNumber} is ${preview.protectedTimetable.status.replaceAll('_', ' ')}. Return it to an editable state before applying trainer exchanges.`
                        : 'This timetable is protected by its publication workflow. Return it to an editable state before applying trainer exchanges.'}
                  </p>
                </div>

                {draftLifecycleStatus !== 'success' ? (
                  <form action={draftLifecycleAction}>
                    <input type="hidden" name="academicPeriodId" value={preview.academicPeriod.id} />
                    <input type="hidden" name="expectedWorkingPeriodId" value={workingPeriodId} />
                    <Button
                      type="submit"
                      disabled={draftLifecyclePending || isReadOnlyPeriod}
                      leadingIcon={draftLifecyclePending ? (
                        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                      ) : (
                        <LockOpen className="size-4" aria-hidden="true" />
                      )}
                    >
                      {draftLifecyclePending
                        ? 'Returning to draft'
                        : 'Return timetable to draft'}
                    </Button>
                  </form>
                ) : null}
              </div>

              {draftLifecycleMessage ? (
                <div className="mt-4" aria-live="polite">
                  <FormStatusMessage
                    status={draftLifecycleStatus === 'success' ? 'success' : 'error'}
                    title={draftLifecycleStatus === 'success' ? 'Ready for editing' : 'Timetable not changed'}
                    message={draftLifecycleMessage}
                  />
                </div>
              ) : null}
            </section>
          ) : null}

          {exchangeMessage &&
          draftLifecycleStatus !== 'success' ? (
            <div
              ref={exchangeStatusRef}
              tabIndex={-1}
              aria-live="polite"
              className="outline-none"
            >
              <FormStatusMessage
                status={exchangeState.status === 'success' ? 'success' : 'error'}
                title={exchangeState.status === 'success'
                  ? 'Exchange applied'
                  : exchangeRequiresTimetableReopen
                    ? 'Draft required'
                    : 'Exchange not applied'}
                message={exchangeMessage}
              />
            </div>
          ) : null}

          {preview.exchangeSuggestionsEvaluated === false &&
          preview.unscheduled.length > 0 ? (
            <form
              action={formAction}
              className="flex flex-col gap-3 rounded-2xl border border-primary-soft bg-primary-subtle p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Check for another repair
                </p>
              </div>
              <input type="hidden" name="academicPeriodId" value={preview.academicPeriod.id} />
              <input type="hidden" name="expectedWorkingPeriodId" value={workingPeriodId} />
              <input type="hidden" name="overwriteExisting" value={overwriteExisting ? 'true' : 'false'} />
              <input type="hidden" name="autoAssignRooms" value={autoAssignRooms ? 'true' : 'false'} />
              <Button
                type="submit"
                variant="outline"
                disabled={pending || isReadOnlyPeriod}
                leadingIcon={pending ? (
                  <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Sparkles className="size-4" aria-hidden="true" />
                )}
              >
                {pending ? 'Scanning repairs' : 'Scan remaining smart repairs'}
              </Button>
            </form>
          ) : null}

          <GeneratorUnscheduledList
            sessions={
              preview.unscheduled
            }
            academicPeriodId={preview.academicPeriod.id}
            expectedWorkingPeriodId={workingPeriodId}
            exchangeAction={exchangeAction}
            exchangePending={exchangePending || isReadOnlyPeriod}
            exchangeSuggestionsEvaluated={
              preview.exchangeSuggestionsEvaluated ?? true
            }
          />

          <GeneratorConflictList
            conflicts={
              preview.conflicts
            }
          />

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">
                Master timetable preview
              </h2>

              <p className="mt-1 text-sm text-text-muted">
                Generated{' '}
                {new Date(
                  preview.generatedAt,
                ).toLocaleString()}.
                No session has been saved yet.
                {preview.unscheduled.length > 0
                  ? ` ${preview.unscheduled.length} unresolved session${preview.unscheduled.length === 1 ? ' is' : 's are'} omitted from this grid.`
                  : ''}
              </p>
            </div>

            <GeneratorMasterGrid preview={preview} />

            <GeneratorSessionTable
              sessions={preview.sessions}
            />
          </section>

          <section className="rounded-2xl border border-primary-soft bg-primary-subtle p-5">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <h2 className="font-semibold text-text-primary">
                  Save draft timetable for {workingPeriod.code}
                </h2>
                <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
                  Saving regenerates from current authoritative data for {workingPeriod.name}, replaces editable draft sessions, preserves locked sessions and records an auditable generation run.
                </p>
              </div>
              <form ref={persistFormRef} action={persistAction}>
                <input type="hidden" name="academicPeriodId" value={preview.academicPeriod.id} />
                <input type="hidden" name="expectedWorkingPeriodId" value={workingPeriodId} />
                <input type="hidden" name="overwriteExisting" value={overwriteExisting ? 'true' : 'false'} />
                <input type="hidden" name="autoAssignRooms" value={autoAssignRooms ? 'true' : 'false'} />
                <Button
                  type="button"
                  size="lg"
                  onClick={() => setConfirmIntent('save')}
                  disabled={
                    isReadOnlyPeriod ||
                    persistPending ||
                    !preview.readiness.isReady ||
                    preview.statistics.unscheduledSessionCount > 0 ||
                    preview.statistics.blockedConflictCount > 0
                  }
                  leadingIcon={persistPending ? (
                    <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
                  ) : (
                    <Save className="size-4" aria-hidden="true" />
                  )}
                >
                  {persistPending ? 'Saving draft...' : 'Save draft timetable'}
                </Button>
              </form>
            </div>
            {persistState.message ? (
              <div className="mt-4">
                <FormStatusMessage
                  status={persistState.status === 'success' ? 'success' : 'error'}
                  message={persistState.message}
                />
              </div>
            ) : null}
          </section>
        </div>
      )}

      <NativeConfirmDialog
        open={confirmIntent === 'generate'}
        variant={workingPeriod.status === 'planned' ? 'warning' : 'default'}
        title={`Generate timetable preview for ${workingPeriod.code}?`}
        description={
          <div className="space-y-2 text-left">
            <p>
              Target semester:{' '}
              <span className="font-bold text-text-primary">
                {workingPeriod.code} — {workingPeriod.name}
              </span>{' '}
              ({workingPeriod.status === 'active' ? 'Live semester' : 'Planned semester'}).
            </p>
            <p>
              Mode:{' '}
              <span className="font-semibold">
                {overwriteExisting
                  ? 'Replace editable draft sessions on save'
                  : 'Incremental placement around existing classes'}
              </span>
              .
            </p>
            {protectedTimetable ? (
              <p className="flex items-start gap-1.5 rounded-lg border border-amber-300 bg-amber-50 p-2 text-[11px] text-amber-950">
                <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-amber-700" aria-hidden="true" />
                <span>
                  This period currently has a{' '}
                  <strong>{protectedTimetable.status.replaceAll('_', ' ')}</strong>{' '}
                  timetable (v{protectedTimetable.versionNumber}).
                </span>
              </p>
            ) : null}
          </div>
        }
        confirmLabel={`Generate for ${workingPeriod.code}`}
        pending={pending}
        onConfirm={executeConfirmedIntent}
        onCancel={() => setConfirmIntent(null)}
      />

      <NativeConfirmDialog
        open={confirmIntent === 'save'}
        variant="warning"
        title={`Save draft timetable to ${workingPeriod.code}?`}
        description={
          <div className="space-y-2 text-left">
            <p>
              This will write{' '}
              <span className="font-bold text-text-primary">
                {preview?.statistics.scheduledSessionCount ?? 0} sessions
              </span>{' '}
              to{' '}
              <span className="font-bold text-text-primary">
                {workingPeriod.code} — {workingPeriod.name}
              </span>{' '}
              ({workingPeriod.status === 'active' ? 'Live semester' : 'Planned semester'}).
            </p>
            <p>
              {overwriteExisting
                ? 'Existing unlocked draft sessions in this semester will be replaced while locked sessions remain preserved.'
                : 'Existing unlocked sessions will be kept and only new sessions will be added.'}
            </p>
          </div>
        }
        confirmLabel={`Save to ${workingPeriod.code}`}
        pending={persistPending}
        onConfirm={executeConfirmedIntent}
        onCancel={() => setConfirmIntent(null)}
      />

      <NativeConfirmDialog
        open={confirmIntent === 'clear'}
        variant="danger"
        title={`Clear all timetable history for ${workingPeriod.code}?`}
        description={
          <p className="text-left">
            This permanently deletes saved sessions, generation runs, editor changes, and published versions for{' '}
            <span className="font-bold text-text-primary">
              {workingPeriod.code} — {workingPeriod.name}
            </span>
            . Allocations and master setup remain untouched.
          </p>
        }
        confirmLabel={`Clear ${workingPeriod.code}`}
        pending={resetPending}
        onConfirm={executeConfirmedIntent}
        onCancel={() => setConfirmIntent(null)}
      />
    </div>
  );
}
