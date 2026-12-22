import { describe, expect, it } from 'vitest';

import { buildTimetableReports } from '@/features/timetable-reports/aggregation';
import type { TimetableReportRow } from '@/features/timetable-reports/types';
import { compareCohortsChronologically } from '@/lib/timetable/cohort-order';

describe('compareCohortsChronologically', () => {
  it('orders cohorts by programme and intake from oldest to newest', () => {
    const unsorted = [
      'CND JAN 27',
      'CND SEPT 26',
      'CND MAY 26',
      'CND JAN/MAR 26',
      'CND SEPT 25',
      'CHN MAY 25',
      'DNDT JAN 27',
      'DNDT SEPT 26',
      'DHN MAY 25',
      'DHN SEPT 24',
      'DHN JAN/MAR 25',
    ];

    expect([...unsorted].sort(compareCohortsChronologically)).toEqual([
      'CHN MAY 25',
      'CND SEPT 25',
      'CND JAN/MAR 26',
      'CND MAY 26',
      'CND SEPT 26',
      'CND JAN 27',
      'DHN SEPT 24',
      'DHN JAN/MAR 25',
      'DHN MAY 25',
      'DNDT SEPT 26',
      'DNDT JAN 27',
    ]);
  });

  it('handles hyphenated 4-digit cohort codes identically', () => {
    const codes = [
      'CND-JAN-2027',
      'CND-MAY-2026',
      'CND-SEP-2025',
      'CND-JAN-MAR-2026',
      'CND-SEP-2026',
      'CHN-MAY-2025',
    ];

    expect([...codes].sort(compareCohortsChronologically)).toEqual([
      'CHN-MAY-2025',
      'CND-SEP-2025',
      'CND-JAN-MAR-2026',
      'CND-MAY-2026',
      'CND-SEP-2026',
      'CND-JAN-2027',
    ]);
  });

  it('includes shared classes under every participating cohort in buildTimetableReports', () => {
    const rows: TimetableReportRow[] = [
      {
        sessionId: 'shared-hiv',
        day: 'Friday',
        daySequence: 5,
        startsAt: '08:00',
        endsAt: '10:00',
        durationMinutes: 120,
        cohort: 'DND MAY 26',
        cohortSize: 24,
        participantCohorts: [
          { id: 'dnd', code: 'DND-MAY-2026', name: 'DND MAY 26' },
          { id: 'chn', code: 'CHN-MAY-2025', name: 'CHN MAY 25' },
        ],
        unitCode: 'DND 1305',
        unitName: 'Nutrition in HIV and Aids',
        trainerId: 't1',
        trainer: 'Elias Kirimi',
        trainerTargetHours: 12,
        roomCode: 'CLIN-S',
        roomName: 'Clinical site',
        status: 'draft',
        isLocked: false,
      },
      {
        sessionId: 'chn-own',
        day: 'Monday',
        daySequence: 1,
        startsAt: '10:30',
        endsAt: '12:30',
        durationMinutes: 120,
        cohort: 'CHN MAY 25',
        cohortSize: 10,
        participantCohorts: [
          { id: 'chn', code: 'CHN-MAY-2025', name: 'CHN MAY 25' },
        ],
        unitCode: 'CHN 2305',
        unitName: 'Community diagnosis and mobilization',
        trainerId: 't2',
        trainer: 'Martin Wanjohi',
        trainerTargetHours: 16,
        roomCode: 'HSD2',
        roomName: 'HSD 2',
        status: 'draft',
        isLocked: false,
      },
    ];

    const report = buildTimetableReports(rows);
    expect(report.byCohort.map((g) => g.label)).toEqual(['CHN MAY 25', 'DND MAY 26']);
    expect(report.byCohort[0].sessionCount).toBe(2);
    expect(report.byCohort[0].secondaryLabel).toBe('10 learners');
    expect(report.byCohort[0].contactHours).toBe(4);
    expect(report.byCohort[1].sessionCount).toBe(1);
    expect(report.summary.distinctCohorts).toBe(2);
  });
});
