export const WORKING_PERIOD_COOKIE_NAME = 'ap_working_period_id';

export interface SelectableAcademicPeriod {
  id: string;
  status: string;
}

export interface ConfigurableAcademicPeriod extends SelectableAcademicPeriod {
  academicYear?: {
    status: string;
  } | null;
}

export interface WorkingOrderedAcademicPeriod extends ConfigurableAcademicPeriod {
  startsOn: string;
  sequenceNumber?: number;
  code?: string;
  name?: string;
}

export interface ChronologicalAcademicPeriod {
  startsOn: string;
  sequenceNumber?: number;
  code?: string;
  name?: string;
}

export interface WorkingAcademicPeriodGroupable extends WorkingOrderedAcademicPeriod {
  id: string;
  academicYearId?: string;
  academicYearName?: string;
}

export interface WorkingSemesterYearGroup<
  T extends WorkingAcademicPeriodGroupable,
> {
  key: string;
  label: string;
  periods: T[];
}

export function isWorkingSelectablePeriod<
  T extends ConfigurableAcademicPeriod,
>(period: T): boolean {
  return (
    ['active', 'planned', 'closed'].includes(period.status) &&
    period.academicYear?.status !== 'archived'
  );
}

export function isTimetableMutationAllowedStatus(status: string): boolean {
  return status === 'active' || status === 'planned';
}

/**
 * Sorts academic periods strictly chronologically by start date, then sequence
 * number within an academic year, then code/name.
 */
export function compareAcademicPeriodsChronologically(
  first: ChronologicalAcademicPeriod,
  second: ChronologicalAcademicPeriod,
): number {
  const dateDiff = first.startsOn.localeCompare(second.startsOn);
  if (dateDiff !== 0) return dateDiff;

  const seqDiff =
    (first.sequenceNumber ?? Number.MAX_SAFE_INTEGER) -
    (second.sequenceNumber ?? Number.MAX_SAFE_INTEGER);
  if (seqDiff !== 0) return seqDiff;

  return (first.code ?? first.name ?? '').localeCompare(
    second.code ?? second.name ?? '',
  );
}

export function sortWorkingAcademicPeriods<
  T extends WorkingOrderedAcademicPeriod,
>(periods: T[]): T[] {
  return [...periods].sort(compareAcademicPeriodsChronologically);
}

function resolveYearGroupMeta(period: WorkingAcademicPeriodGroupable): {
  key: string;
  label: string;
} {
  const explicitName = period.academicYearName?.trim();
  const explicitId = period.academicYearId?.trim();
  if (explicitName) {
    return {
      key: explicitId || `name-${explicitName}`,
      label: explicitName,
    };
  }

  const yearPrefix = period.startsOn.match(/^(\d{4})-/)?.[1];
  if (yearPrefix) {
    return {
      key: explicitId || `year-${yearPrefix}`,
      label: yearPrefix,
    };
  }

  return {
    key: explicitId || 'default',
    label: 'Academic periods',
  };
}

export function groupWorkingAcademicPeriodsByYear<
  T extends WorkingAcademicPeriodGroupable,
>(periods: T[]): WorkingSemesterYearGroup<T>[] {
  const sorted = sortWorkingAcademicPeriods(periods);
  const groups = new Map<string, WorkingSemesterYearGroup<T>>();

  for (const period of sorted) {
    const meta = resolveYearGroupMeta(period);
    const existing = groups.get(meta.key);
    if (existing) {
      existing.periods.push(period);
    } else {
      groups.set(meta.key, {
        key: meta.key,
        label: meta.label,
        periods: [period],
      });
    }
  }

  return [...groups.values()];
}

/**
 * Resolves the initial Academic Year group key to display when opening the
 * switcher: the active working semester's year, then the live semester's year,
 * then the first chronological year group.
 */
export function resolveDefaultWorkingYearKey<
  T extends WorkingAcademicPeriodGroupable,
>(
  groups: WorkingSemesterYearGroup<T>[],
  workingPeriodId?: string | null,
  livePeriodId?: string | null,
): string {
  if (workingPeriodId) {
    const workingGroup = groups.find((group) =>
      group.periods.some((period) => period.id === workingPeriodId),
    );
    if (workingGroup) return workingGroup.key;
  }

  if (livePeriodId) {
    const liveGroup = groups.find((group) =>
      group.periods.some((period) => period.id === livePeriodId),
    );
    if (liveGroup) return liveGroup.key;
  }

  return groups[0]?.key ?? '';
}

export function resolveWorkingAcademicPeriodId<
  T extends SelectableAcademicPeriod,
>({
  periods,
  cookiePeriodId,
  profilePeriodId,
}: {
  periods: T[];
  cookiePeriodId?: string | null;
  profilePeriodId?: string | null;
}): string {
  const cookieCandidate = cookiePeriodId?.trim();
  if (
    cookieCandidate &&
    periods.some((period) => period.id === cookieCandidate)
  ) {
    return cookieCandidate;
  }

  const profileCandidate = profilePeriodId?.trim();
  if (
    profileCandidate &&
    periods.some((period) => period.id === profileCandidate)
  ) {
    return profileCandidate;
  }

  return (
    periods.find((period) => period.status === 'active')?.id ??
    periods.find((period) => period.status === 'planned')?.id ??
    periods[0]?.id ??
    ''
  );
}

const MONTH_NAME_PATTERN =
  /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i;

const PERIOD_MONTH_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  timeZone: 'UTC',
});

const PERIOD_MONTH_YEAR_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
});

export function formatWorkingPeriodSpan(startsOn: string, endsOn: string): string {
  const start = new Date(`${startsOn}T00:00:00.000Z`);
  const end = new Date(`${endsOn}T00:00:00.000Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return '';
  }
  if (start.getUTCFullYear() === end.getUTCFullYear()) {
    return `${PERIOD_MONTH_FORMATTER.format(start)} – ${PERIOD_MONTH_YEAR_FORMATTER.format(end)}`;
  }
  return `${PERIOD_MONTH_YEAR_FORMATTER.format(start)} – ${PERIOD_MONTH_YEAR_FORMATTER.format(end)}`;
}

/**
 * Formats a concise semester subtitle without repeating the month span when the
 * semester name already includes month names or duplicates the period code.
 */
export function formatWorkingSemesterSubtitle(period: {
  code: string;
  name: string;
  startsOn: string;
  endsOn: string;
}): string {
  const trimmedName = period.name.trim();
  const trimmedCode = period.code.trim();
  const span = formatWorkingPeriodSpan(period.startsOn, period.endsOn);

  if (!trimmedName || trimmedName.toUpperCase() === trimmedCode.toUpperCase()) {
    return span;
  }

  if (MONTH_NAME_PATTERN.test(trimmedName)) {
    return trimmedName;
  }

  return span ? `${trimmedName} · ${span}` : trimmedName;
}

export function isTimetableConfigurablePeriod<
  T extends ConfigurableAcademicPeriod,
>(
  period: T,
  options: { includeClosed?: boolean } = {},
): boolean {
  const allowedStatuses = options.includeClosed
    ? ['active', 'planned', 'closed']
    : ['active', 'planned'];

  if (!allowedStatuses.includes(period.status)) {
    return false;
  }

  return period.academicYear?.status !== 'archived';
}

export function computeCohortStageForPeriod({
  intakeDate,
  periodStartsOn,
  totalAcademicPeriods,
}: {
  intakeDate: string | null | undefined;
  periodStartsOn: string | null | undefined;
  totalAcademicPeriods?: number | null;
}): number | null {
  if (!intakeDate || !periodStartsOn) {
    return null;
  }

  const intake = new Date(`${intakeDate.slice(0, 10)}T00:00:00Z`);
  const periodStart = new Date(`${periodStartsOn.slice(0, 10)}T00:00:00Z`);

  if (Number.isNaN(intake.getTime()) || Number.isNaN(periodStart.getTime())) {
    return null;
  }

  const intakeTermIndex =
    intake.getUTCFullYear() * 3 + Math.floor(intake.getUTCMonth() / 4);
  const periodTermIndex =
    periodStart.getUTCFullYear() * 3 + Math.floor(periodStart.getUTCMonth() / 4);
  const stage = periodTermIndex - intakeTermIndex + 1;

  if (stage < 1) {
    return null;
  }

  if (
    typeof totalAcademicPeriods === 'number' &&
    totalAcademicPeriods > 0 &&
    stage > totalAcademicPeriods
  ) {
    return null;
  }

  return stage;
}

export function prioritizeActiveAcademicPeriods<
  T extends SelectableAcademicPeriod,
>(periods: T[]): T[] {
  return [...periods].sort((first, second) => {
    const firstPriority = first.status === 'active' ? 0 : 1;
    const secondPriority = second.status === 'active' ? 0 : 1;

    return firstPriority - secondPriority;
  });
}

export function resolveAcademicPeriodId<
  T extends SelectableAcademicPeriod,
>(periods: T[], requestedId?: string | null): string {
  const requested = requestedId?.trim();

  if (
    requested &&
    periods.some((period) => period.id === requested)
  ) {
    return requested;
  }

  return (
    periods.find((period) => period.status === 'active')?.id ??
    periods[0]?.id ??
    ''
  );
}
