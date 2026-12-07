import { describe, expect, it } from 'vitest';

import { buildTimetableReports } from '@/features/timetable-reports/aggregation';
import { getMasterSessionPresentation } from '@/features/timetable-reports/master-presentation';
import type { TimetableReportRow } from '@/features/timetable-reports/types';
import {
  formatTrainerNameAndNumber,
  formatUnitCodeAndName,
} from '@/lib/timetable/labels';

const row: TimetableReportRow = {
  sessionId: 'session-1',
  day: 'Monday',
  daySequence: 1,
  startsAt: '08:00',
  endsAt: '10:00',
  durationMinutes: 120,
  cohort: 'CND September 2026',
  cohortSize: 35,
  participantCohorts: [],
  unitCode: 'CND 1101',
  unitName: 'Communication Skills',
  trainerId: 'trainer-1',
  trainer: 'Trainer A',
  trainerStaffNumber: 'ICM/PN214',
  trainerTargetHours: 20,
  roomCode: null,
  roomName: 'No room assigned',
  status: 'draft',
  isLocked: false,
};

describe('master timetable presentation', () => {
  it('shows both unit code and unit name along with trainer name and PN number', () => {
    const presentation = getMasterSessionPresentation(row);

    expect(presentation.unitCode).toBe('CND 1101');
    expect(presentation.unitName).toBe('Communication Skills');
    expect(presentation.unitLabel).toBe('CND 1101 · Communication Skills');
    expect(presentation.trainer).toBe('Trainer A (ICM/PN214)');
  });

  it('labels the current venue as unallocated', () => {
    expect(getMasterSessionPresentation(row).venue).toBe('Unallocated');
  });

  it('uses a future assigned room name as the venue', () => {
    expect(getMasterSessionPresentation({
      ...row,
      roomCode: 'LAB-1',
      roomName: 'Nutrition Laboratory',
    }).venue).toBe('Nutrition Laboratory');
  });

  it('includes trainer PN number in grouped trainer reports and handles missing codes gracefully', () => {
    const reports = buildTimetableReports([row]);
    expect(reports.byTrainer[0]?.label).toBe('Trainer A (ICM/PN214)');
    expect(reports.workload[0]?.label).toBe('Trainer A (ICM/PN214)');

    expect(formatUnitCodeAndName('—', 'Communication Skills')).toBe('Communication Skills');
    expect(formatTrainerNameAndNumber('Trainer A', null)).toBe('Trainer A');
    expect(formatTrainerNameAndNumber('Unassigned trainer', 'ICM/PN001')).toBe('Unassigned');
  });
});
