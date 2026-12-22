import { describe, expect, it } from 'vitest';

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
});
