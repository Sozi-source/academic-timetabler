const PLACEHOLDER_CODES = new Set(['', '-', '—']);

function cleanCode(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed || PLACEHOLDER_CODES.has(trimmed)) {
    return null;
  }

  return trimmed;
}

/**
 * Formats a unit using both its code and name when available
 * (e.g. "CND 1101 · Communication Skills").
 */
export function formatUnitCodeAndName(
  unitCode: string | null | undefined,
  unitName: string | null | undefined,
  fallback = 'Unnamed unit',
): string {
  const code = cleanCode(unitCode);
  const name = unitName?.trim() || null;

  if (!code && !name) return fallback;
  if (!code) return name ?? fallback;
  if (!name) return code;
  if (code.toLocaleLowerCase() === name.toLocaleLowerCase()) return name;
  return `${code} · ${name}`;
}

/**
 * Formats a trainer's full name together with their PN / staff number
 * when available (e.g. "Milkah Wambui Kinuthia (ICM/PN214)").
 */
export function formatTrainerNameAndNumber(
  trainerName: string | null | undefined,
  staffNumber: string | null | undefined,
  fallback = 'Unassigned',
): string {
  const name = trainerName?.trim() || null;
  if (
    !name ||
    name === 'Unassigned trainer' ||
    name === 'Unassigned' ||
    name === 'UNASSIGNED'
  ) {
    return fallback;
  }

  const pn = cleanCode(staffNumber);
  return pn ? `${name} (${pn})` : name;
}
