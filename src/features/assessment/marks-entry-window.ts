export interface AssessmentEntryFlagsRow {
  status?: string | null;
  exam_marks_finalized_at?: string | null;
  trainer_entry_open?: boolean | null;
  trainer_cat_entry_open?: boolean | null;
  trainer_exam_entry_open?: boolean | null;
}

export interface ResolvedEntryWindow {
  trainerEntryOpen: boolean;
  trainerCatEntryOpen: boolean;
  trainerExamEntryOpen: boolean;
}

/**
 * Resolves phased marks entry window flags for a single assessment event row.
 *
 * - Closed or exam-finalized markbooks always resolve to closed for exam entry.
 * - `trainer_cat_entry_open` falls back to `trainer_entry_open` only when the
 *   phased column is absent (`undefined`/`null`) on legacy database schemas.
 * - `trainer_exam_entry_open` fails closed (`false`) whenever absent or null.
 */
export function resolveAssessmentEntryWindow(
  event: AssessmentEntryFlagsRow | null | undefined,
): ResolvedEntryWindow {
  if (!event) {
    return {
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    };
  }

  const isClosed = event.status === 'closed';
  const isExamFinalized = Boolean(event.exam_marks_finalized_at);
  const generalOpen = event.trainer_entry_open === true && !isClosed && !isExamFinalized;

  const rawCatOpen =
    typeof event.trainer_cat_entry_open === 'boolean'
      ? event.trainer_cat_entry_open
      : event.trainer_entry_open === true;
  const trainerCatEntryOpen = rawCatOpen && !isClosed;

  const trainerExamEntryOpen =
    event.trainer_exam_entry_open === true && !isClosed && !isExamFinalized;

  return {
    trainerEntryOpen: generalOpen || trainerCatEntryOpen || trainerExamEntryOpen,
    trainerCatEntryOpen,
    trainerExamEntryOpen,
  };
}

/**
 * Aggregates entry windows across multiple sibling assessment events.
 * Uses strict `every` semantics for component gates so UI matches server-side
 * enforcement (`save/route.ts`). Returns all-false when given zero events.
 */
export function aggregateAssessmentEntryWindows(
  events: ReadonlyArray<AssessmentEntryFlagsRow | null | undefined>,
): ResolvedEntryWindow {
  if (events.length === 0) {
    return {
      trainerEntryOpen: false,
      trainerCatEntryOpen: false,
      trainerExamEntryOpen: false,
    };
  }

  const resolved = events.map((event) => resolveAssessmentEntryWindow(event));

  return {
    trainerEntryOpen: resolved.some((w) => w.trainerEntryOpen),
    trainerCatEntryOpen: resolved.every((w) => w.trainerCatEntryOpen),
    trainerExamEntryOpen: resolved.every((w) => w.trainerExamEntryOpen),
  };
}
