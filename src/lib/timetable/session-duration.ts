/**
 * A standard teaching day has three 2-hour sessions (08:00–10:00, 10:30–12:30,
 * and 14:00–16:00). The wall-clock span is 480 minutes (8 hours), which
 * includes the 30-min morning break and 90-min lunch break. Actual teaching
 * contact time for a full-day rotation/session is 360 minutes (6 hours).
 */
export const FULL_DAY_WALL_CLOCK_MINUTES = 480;
export const FULL_DAY_TEACHING_MINUTES = 360;

export function clockToMinutes(value: string): number {
  const [hours, minutes] = value.slice(0, 5).split(':').map(Number);
  return hours * 60 + minutes;
}

export function computeSessionTeachingMinutes(
  startsAt: string,
  endsAt: string,
  isFullDaySession?: boolean,
): number {
  const rawMinutes = Math.max(0, clockToMinutes(endsAt) - clockToMinutes(startsAt));
  if (isFullDaySession || rawMinutes >= FULL_DAY_WALL_CLOCK_MINUTES) {
    return FULL_DAY_TEACHING_MINUTES;
  }
  return rawMinutes;
}
