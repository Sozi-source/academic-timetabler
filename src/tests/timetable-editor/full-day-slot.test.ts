import { describe, expect, it } from 'vitest';

import {
  FULL_DAY_OPTION_VALUE,
  isFullDaySessionRange,
  resolveFullDaySlotRange,
} from '@/features/timetable-editor/full-day-slot';
import type { EditorData } from '@/features/timetable-editor/types';

const sampleSlots: EditorData['timeSlots'] = [
  {
    id: 'slot-as',
    label: 'Afternoon Session · 14:00–16:00',
    startsAt: '14:00:00',
    endsAt: '16:00:00',
    sequenceNumber: 3,
  },
  {
    id: 'slot-ms',
    label: 'Morning Session · 08:00–10:00',
    startsAt: '08:00:00',
    endsAt: '10:00:00',
    sequenceNumber: 1,
  },
  {
    id: 'slot-mms',
    label: 'Mid-Morning Session · 10:30–12:30',
    startsAt: '10:30:00',
    endsAt: '12:30:00',
    sequenceNumber: 2,
  },
];

describe('timetable-editor full-day slot helper', () => {
  it('resolves full day range ordered by sequenceNumber regardless of input order', () => {
    const range = resolveFullDaySlotRange(sampleSlots);
    expect(range).toEqual({
      firstSlotId: 'slot-ms',
      lastSlotId: 'slot-as',
      startsAt: '08:00:00',
      endsAt: '16:00:00',
      label: 'Full Day · 08:00–16:00',
    });
    expect(FULL_DAY_OPTION_VALUE).toBe('full_day');
  });

  it('returns null when fewer than two teaching slots exist', () => {
    expect(resolveFullDaySlotRange([sampleSlots[1]])).toBeNull();
    expect(resolveFullDaySlotRange([])).toBeNull();
  });

  it('detects full-day span when start and end slot identifiers differ', () => {
    expect(isFullDaySessionRange('slot-ms', 'slot-as')).toBe(true);
    expect(isFullDaySessionRange('slot-ms', 'slot-ms')).toBe(false);
  });
});
