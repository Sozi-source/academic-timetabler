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

export function sortWorkingAcademicPeriods<
  T extends WorkingOrderedAcademicPeriod,
>(periods: T[]): T[] {
  const rank = (status: string) => {
    if (status === 'active') return 0;
    if (status === 'planned') return 1;
    if (status === 'closed') return 2;
    return 3;
  };

  return [...periods].sort((first, second) => {
    const rankDiff = rank(first.status) - rank(second.status);
    if (rankDiff !== 0) return rankDiff;

    if (first.status === 'planned') {
      return first.startsOn.localeCompare(second.startsOn);
    }

    return second.startsOn.localeCompare(first.startsOn);
  });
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
    periods[0]?.id ??
    ''
  );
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
