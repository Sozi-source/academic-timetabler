import type { EditorData } from './types';

export const FULL_DAY_OPTION_VALUE = 'full_day';

export interface FullDaySlotRange {
  firstSlotId: string;
  lastSlotId: string;
  startsAt: string;
  endsAt: string;
  label: string;
}

/**
 * Resolves the contiguous full-day teaching range (e.g. 08:00–16:00)
 * from the active Academic Period's configured teaching slots.
 */
export function resolveFullDaySlotRange(
  timeSlots: EditorData['timeSlots'],
): FullDaySlotRange | null {
  if (timeSlots.length < 2) {
    return null;
  }

  const ordered = [...timeSlots].sort(
    (a, b) => a.sequenceNumber - b.sequenceNumber || a.startsAt.localeCompare(b.startsAt),
  );
  const first = ordered[0];
  const last = ordered.at(-1);
  if (!first || !last || first.id === last.id || first.startsAt >= last.endsAt) {
    return null;
  }

  return {
    firstSlotId: first.id,
    lastSlotId: last.id,
    startsAt: first.startsAt,
    endsAt: last.endsAt,
    label: `Full Day · ${first.startsAt.slice(0, 5)}–${last.endsAt.slice(0, 5)}`,
  };
}

/**
 * Returns true when a scheduled session currently spans multiple teaching slots.
 */
export function isFullDaySessionRange(
  startTimeSlotId: string,
  endTimeSlotId: string,
): boolean {
  return Boolean(startTimeSlotId && endTimeSlotId && startTimeSlotId !== endTimeSlotId);
}
