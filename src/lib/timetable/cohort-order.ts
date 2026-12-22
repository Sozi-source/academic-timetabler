const MONTH_ORDER: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

interface ParsedCohortKey {
  programme: string;
  year: number;
  month: number;
  raw: string;
}

function parseCohortSortKey(value: string): ParsedCohortKey {
  const raw = value.trim();
  const normalized = raw.toUpperCase();
  const tokens = normalized.split(/[\s\-_/]+/).filter(Boolean);
  const programme = tokens[0] ?? normalized;

  let year = Number.MAX_SAFE_INTEGER;
  let month = Number.MAX_SAFE_INTEGER;

  for (let index = 1; index < tokens.length; index += 1) {
    const token = tokens[index];
    const lower = token.toLowerCase();

    if (month === Number.MAX_SAFE_INTEGER && lower in MONTH_ORDER) {
      month = MONTH_ORDER[lower];
      continue;
    }

    if (/^\d{4}$/.test(token)) {
      year = Number(token);
      continue;
    }

    if (/^\d{2}$/.test(token)) {
      year = 2000 + Number(token);
    }
  }

  return { programme, year, month, raw };
}

/**
 * Sorts cohorts by programme prefix (CHN, CND, DHN, DND, DNDT, ...) and then
 * chronologically by intake year and month from oldest to newest
 * (e.g. CHN MAY 25, CND SEPT 25, CND JAN/MAR 26, CND MAY 26, CND SEPT 26, CND JAN 27).
 */
export function compareCohortsChronologically(left: string, right: string): number {
  const a = parseCohortSortKey(left);
  const b = parseCohortSortKey(right);

  if (a.programme !== b.programme) {
    return a.programme.localeCompare(b.programme);
  }
  if (a.year !== b.year) {
    return a.year - b.year;
  }
  if (a.month !== b.month) {
    return a.month - b.month;
  }
  return a.raw.localeCompare(b.raw);
}
