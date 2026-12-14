import { describe, expect, it } from 'vitest';

import {
  formatWorkingSemesterSubtitle,
  groupWorkingAcademicPeriodsByYear,
  isTimetableMutationAllowedStatus,
  isWorkingSelectablePeriod,
  resolveDefaultWorkingYearKey,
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
    sequenceNumber: 1,
    academicYearId: 'ay-2026',
    academicYearName: '2026',
    academicYear: { status: 'active' },
  },
  {
    id: 'p-planned-later',
    code: 'MAY-AUG-27',
    name: 'May-August 2027',
    status: 'planned' as const,
    startsOn: '2027-05-04',
    sequenceNumber: 2,
    academicYearId: 'ay-2027',
    academicYearName: '2027',
    academicYear: { status: 'planned' },
  },
  {
    id: 'p-active',
    code: 'SEP-DEC-26',
    name: 'September-December 2026',
    status: 'active' as const,
    startsOn: '2026-09-07',
    sequenceNumber: 3,
    academicYearId: 'ay-2026',
    academicYearName: '2026',
    academicYear: { status: 'active' },
  },
  {
    id: 'p-planned-next',
    code: 'JAN-APR-27',
    name: 'January-April 2027',
    status: 'planned' as const,
    startsOn: '2027-01-04',
    sequenceNumber: 1,
    academicYearId: 'ay-2027',
    academicYearName: '2027',
    academicYear: { status: 'planned' },
  },
  {
    id: 'p-closed-recent',
    code: 'MAY-AUG-26',
    name: 'May-August 2026',
    status: 'closed' as const,
    startsOn: '2026-05-04',
    sequenceNumber: 2,
    academicYearId: 'ay-2026',
    academicYearName: '2026',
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

  it('orders all selectable periods strictly chronologically', () => {
    expect(sortWorkingAcademicPeriods(samplePeriods).map((p) => p.id)).toEqual([
      'p-closed-old',
      'p-closed-recent',
      'p-active',
      'p-planned-next',
      'p-planned-later',
    ]);
  });

  it('groups semesters chronologically by Academic Year and resolves default year key', () => {
    const groups = groupWorkingAcademicPeriodsByYear(samplePeriods);

    expect(
      groups.map((group) => ({
        key: group.key,
        label: group.label,
        ids: group.periods.map((period) => period.id),
      })),
    ).toEqual([
      {
        key: 'ay-2026',
        label: '2026',
        ids: ['p-closed-old', 'p-closed-recent', 'p-active'],
      },
      {
        key: 'ay-2027',
        label: '2027',
        ids: ['p-planned-next', 'p-planned-later'],
      },
    ]);

    expect(resolveDefaultWorkingYearKey(groups, 'p-planned-next', 'p-active')).toBe('ay-2027');
    expect(resolveDefaultWorkingYearKey(groups, 'missing', 'p-active')).toBe('ay-2026');
    expect(resolveDefaultWorkingYearKey(groups, null, null)).toBe('ay-2026');
  });

  it('breaks equal start-date ties using sequenceNumber and derives fallback year labels', () => {
    const groups = groupWorkingAcademicPeriodsByYear([
      {
        id: 'b',
        code: 'TERM-2',
        status: 'planned' as const,
        startsOn: '2027-01-04',
        sequenceNumber: 2,
      },
      {
        id: 'a',
        code: 'TERM-1',
        status: 'planned' as const,
        startsOn: '2027-01-04',
        sequenceNumber: 1,
      },
    ]);

    expect(groups).toEqual([
      {
        key: 'year-2027',
        label: '2027',
        periods: [
          expect.objectContaining({ id: 'a' }),
          expect.objectContaining({ id: 'b' }),
        ],
      },
    ]);
  });

  it('formats semester subtitles without duplicating month spans or period codes', () => {
    expect(
      formatWorkingSemesterSubtitle({
        code: 'SEP-DEC-26',
        name: 'September-December 2026',
        startsOn: '2026-09-07',
        endsOn: '2026-12-18',
      }),
    ).toBe('September-December 2026');

    expect(
      formatWorkingSemesterSubtitle({
        code: 'SEM-1',
        name: 'Semester 1',
        startsOn: '2026-01-05',
        endsOn: '2026-04-17',
      }),
    ).toBe('Semester 1 · Jan – Apr 2026');

    expect(
      formatWorkingSemesterSubtitle({
        code: 'SEP-DEC-26',
        name: 'SEP-DEC-26',
        startsOn: '2026-09-07',
        endsOn: '2026-12-18',
      }),
    ).toBe('Sept – Dec 2026');
  });

  it('resolves cookie first, then profile preference, then active period, then planned fallback', () => {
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

    expect(
      resolveWorkingAcademicPeriodId({
        periods: [samplePeriods[0], samplePeriods[3], samplePeriods[4]],
        cookiePeriodId: null,
        profilePeriodId: null,
      }),
    ).toBe('p-planned-next');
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
