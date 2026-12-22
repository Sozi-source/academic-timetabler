import { describe, expect, it } from 'vitest';

import {
  FULL_DAY_TEACHING_MINUTES,
  computeSessionTeachingMinutes,
} from '@/lib/timetable/session-duration';

describe('computeSessionTeachingMinutes', () => {
  it('counts standard 2-hour sessions accurately', () => {
    expect(computeSessionTeachingMinutes('08:00', '10:00')).toBe(120);
    expect(computeSessionTeachingMinutes('10:30', '12:30')).toBe(120);
    expect(computeSessionTeachingMinutes('14:00', '16:00')).toBe(120);
  });

  it('counts full-day clinical rotations (08:00–16:00) as 360 minutes (6 hours)', () => {
    expect(computeSessionTeachingMinutes('08:00', '16:00')).toBe(FULL_DAY_TEACHING_MINUTES);
    expect(computeSessionTeachingMinutes('08:00', '16:00')).toBe(360);
    expect(computeSessionTeachingMinutes('08:00', '16:00', true)).toBe(360);
  });

  it('returns 0 when end time precedes start time for non-full-day sessions', () => {
    expect(computeSessionTeachingMinutes('12:00', '10:00')).toBe(0);
  });
});
