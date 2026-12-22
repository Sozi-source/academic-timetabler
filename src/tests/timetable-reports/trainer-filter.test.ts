import { describe, expect, it } from 'vitest';

import { buildTimetableReports } from '@/features/timetable-reports/aggregation';
import {
  filterTrainerTimetableData,
  getTrainerFilterOptions,
  normalizeTrainerScope,
} from '@/features/timetable-reports/trainer-filter';
import type { TimetableReportRow } from '@/features/timetable-reports/types';

const sampleRows: TimetableReportRow[] = [
  {
    sessionId: 's1',
    day: 'Monday',
    daySequence: 1,
    startsAt: '08:00',
    endsAt: '10:00',
    durationMinutes: 120,
    cohort: 'DHN MAY 25',
    cohortSize: 20,
    participantCohorts: [{ id: 'c1', code: 'DHN-MAY-2025', name: 'DHN MAY 25' }],
    unitCode: 'DHN 2307',
    unitName: 'Research Methods',
    trainerId: 't-hnd-1',
    trainer: 'Martin Wanjohi',
    trainerDepartmentId: 'dept-hnd',
    trainerDepartmentName: 'Human Nutrition and Dietetics',
    trainerTargetHours: 20,
    roomCode: 'PT1',
    roomName: 'PT 1',
    status: 'draft',
    isLocked: false,
  },
  {
    sessionId: 's2',
    day: 'Tuesday',
    daySequence: 2,
    startsAt: '10:30',
    endsAt: '12:30',
    durationMinutes: 120,
    cohort: 'DNDT JAN 27',
    cohortSize: 15,
    participantCohorts: [{ id: 'c2', code: 'DNDT-JAN-2027', name: 'DNDT JAN 27' }],
    unitCode: 'DNDT 1105',
    unitName: 'Nutritional Biochemistry',
    trainerId: 't-asc-1',
    trainer: 'Marvin Mutugi',
    trainerDepartmentId: 'dept-asc',
    trainerDepartmentName: 'Applied Sciences',
    trainerTargetHours: 20,
    roomCode: 'DCM1',
    roomName: 'DCM 1',
    status: 'draft',
    isLocked: true,
  },
  {
    sessionId: 's3',
    day: 'Thursday',
    daySequence: 4,
    startsAt: '08:00',
    endsAt: '10:00',
    durationMinutes: 120,
    cohort: 'DHN SEPT 24',
    cohortSize: 18,
    participantCohorts: [{ id: 'c3', code: 'DHN-SEP-2024', name: 'DHN SEPT 24' }],
    unitCode: 'DHN 3203',
    unitName: 'Nutrition Epidemiology',
    trainerId: 't-hnd-2',
    trainer: 'Wilfred Osozi',
    trainerDepartmentId: null,
    trainerDepartmentName: 'Human Nutrition and Dietetics',
    trainerTargetHours: 20,
    roomCode: 'PT1',
    roomName: 'PT 1',
    status: 'draft',
    isLocked: false,
  },
];

describe('trainer timetable filtering', () => {
  const baseData = buildTimetableReports(sampleRows);

  it('normalizes unknown scopes to all', () => {
    expect(normalizeTrainerScope(undefined)).toBe('all');
    expect(normalizeTrainerScope('invalid')).toBe('all');
    expect(normalizeTrainerScope('department')).toBe('department');
    expect(normalizeTrainerScope('single')).toBe('single');
  });

  it('returns all trainers when scope is all', () => {
    const result = filterTrainerTimetableData(baseData, { scope: 'all' });
    expect(result.byTrainer).toHaveLength(3);
    expect(result.summary.totalSessions).toBe(3);
  });

  it('filters to active department trainers using department_id with home_department fallback', () => {
    const result = filterTrainerTimetableData(baseData, {
      scope: 'department',
      departmentId: 'dept-hnd',
      departmentName: 'Human Nutrition and Dietetics',
    });

    expect(result.byTrainer.map((g) => g.key).sort()).toEqual(['t-hnd-1', 't-hnd-2']);
    expect(result.summary.totalSessions).toBe(2);
    expect(result.summary.totalContactHours).toBe(4);
    expect(result.summary.distinctTrainers).toBe(2);
    expect(result.summary.lockedSessions).toBe(0);
  });

  it('filters to a single trainer and updates summary', () => {
    const result = filterTrainerTimetableData(baseData, {
      scope: 'single',
      trainerId: 't-asc-1',
    });

    expect(result.byTrainer.map((g) => g.key)).toEqual(['t-asc-1']);
    expect(result.summary.totalSessions).toBe(1);
    expect(result.summary.totalContactHours).toBe(2);
    expect(result.summary.lockedSessions).toBe(1);
  });

  it('lists sorted trainer filter options', () => {
    const options = getTrainerFilterOptions(baseData);
    expect(options.map((o) => o.label)).toEqual([
      'Martin Wanjohi',
      'Marvin Mutugi',
      'Wilfred Osozi',
    ]);
  });
});
