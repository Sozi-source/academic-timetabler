import { describe, expect, it } from 'vitest';

import {
  isTimetableMutationAllowedStatus,
  isWorkingSelectablePeriod,
  resolveWorkingAcademicPeriodId,
  sortWorkingAcademicPeriods,
} from '@/features/academic-periods/selection';
import { evaluateWorkingPeriodMutationGuard } from '@/features/academic-periods/working-period-guard-domain';

const samplePeriods = [
  {
    id: 'p-closed-old',
    code: 'JAN-APR-26',
    name: 'January-April 2026',
    status: 'closed' as const,
    startsOn: '2026-01-05',
    academicYear: { status: 'active' },
  },
  {
    id: 'p-planned-later',
    code: 'MAY-AUG-27',
    name: 'May-August 2027',
    status: 'planned' as const,
    startsOn: '2027-05-04',
    academicYear: { status: 'planned' },
  },
  {
    id: 'p-active',
    code: 'SEP-DEC-26',
    name: 'September-December 2026',
    status: 'active' as const,
    startsOn: '2026-09-07',
    academicYear: { status: 'active' },
  },
  {
    id: 'p-planned-next',
    code: 'JAN-APR-27',
    name: 'January-April 2027',
    status: 'planned' as const,
    startsOn: '2027-01-04',
    academicYear: { status: 'planned' },
  },
  {
    id: 'p-closed-recent',
    code: 'MAY-AUG-26',
    name: 'May-August 2026',
    status: 'closed' as const,
    startsOn: '2026-05-04',
    academicYear: { status: 'active' },
  },
];

describe('Working Academic Period selection and guardrails', () => {
  it('allows active, planned, and closed non-archived periods for working inspection', () => {
    expect(
      isWorkingSelectablePeriod({
        id: '1',
        status: 'closed',
        academicYear: { status: 'active' },
      }),
    ).toBe(true);

    expect(
      isWorkingSelectablePeriod({
        id: '2',
        status: 'archived',
        academicYear: { status: 'active' },
      }),
    ).toBe(false);

    expect(
      isWorkingSelectablePeriod({
        id: '3',
        status: 'planned',
        academicYear: { status: 'archived' },
      }),
    ).toBe(false);
  });

  it('orders active first, planned chronologically, and closed most-recent first', () => {
    expect(sortWorkingAcademicPeriods(samplePeriods).map((p) => p.id)).toEqual([
      'p-active',
      'p-planned-next',
      'p-planned-later',
      'p-closed-recent',
      'p-closed-old',
    ]);
  });

  it('resolves cookie first, then profile preference, then active period fallback', () => {
    expect(
      resolveWorkingAcademicPeriodId({
        periods: samplePeriods,
        cookiePeriodId: 'p-planned-next',
        profilePeriodId: 'p-closed-recent',
      }),
    ).toBe('p-planned-next');

    expect(
      resolveWorkingAcademicPeriodId({
        periods: samplePeriods,
        cookiePeriodId: 'non-existent',
        profilePeriodId: 'p-closed-recent',
      }),
    ).toBe('p-closed-recent');

    expect(
      resolveWorkingAcademicPeriodId({
        periods: samplePeriods,
        cookiePeriodId: null,
        profilePeriodId: null,
      }),
    ).toBe('p-active');
  });

  it('permits timetable mutations only on active and planned periods', () => {
    expect(isTimetableMutationAllowedStatus('active')).toBe(true);
    expect(isTimetableMutationAllowedStatus('planned')).toBe(true);
    expect(isTimetableMutationAllowedStatus('closed')).toBe(false);
    expect(isTimetableMutationAllowedStatus('archived')).toBe(false);
  });

  it('blocks closed/archived periods and stale-tab or working-period mismatches', () => {
    expect(
      evaluateWorkingPeriodMutationGuard({
        targetPeriod: null,
        workingPeriod: samplePeriods[2],
      }),
    ).toMatchObject({ ok: false, reason: 'not_found' });

    expect(
      evaluateWorkingPeriodMutationGuard({
        targetPeriod: samplePeriods[4],
        workingPeriod: samplePeriods[4],
        actionLabel: 'generate a timetable preview',
      }),
    ).toMatchObject({ ok: false, reason: 'read_only' });

    expect(
      evaluateWorkingPeriodMutationGuard({
        targetPeriod: samplePeriods[2],
        workingPeriod: samplePeriods[3],
        expectedWorkingPeriodId: 'p-active',
      }),
    ).toMatchObject({ ok: false, reason: 'mismatch' });

    expect(
      evaluateWorkingPeriodMutationGuard({
        targetPeriod: samplePeriods[3],
        workingPeriod: samplePeriods[3],
        expectedWorkingPeriodId: 'p-planned-next',
      }),
    ).toEqual({ ok: true });
  });
});
