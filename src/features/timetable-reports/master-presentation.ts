import {
  formatTrainerNameAndNumber,
  formatUnitCodeAndName,
} from '@/lib/timetable/labels';

import type { TimetableReportRow } from './types';

export interface MasterSessionPresentation {
  unitCode: string | null;
  unitName: string;
  unitLabel: string;
  trainer: string;
  venue: string;
}

export function getMasterSessionPresentation(
  row: TimetableReportRow,
): MasterSessionPresentation {
  const hasAssignedVenue = Boolean(row.roomCode);
  const roomName = row.roomName.trim();
  const trimmedCode = row.unitCode.trim();
  const unitCode = trimmedCode && trimmedCode !== '—' && trimmedCode !== '-'
    ? trimmedCode
    : null;
  const unitName = row.unitName.trim() || 'Unnamed unit';

  return {
    unitCode,
    unitName,
    unitLabel: formatUnitCodeAndName(row.unitCode, row.unitName),
    trainer: row.trainerId
      ? formatTrainerNameAndNumber(row.trainer, row.trainerStaffNumber, 'Unassigned')
      : 'Unassigned',
    venue: hasAssignedVenue
      ? roomName && roomName !== 'No room assigned'
        ? roomName
        : row.roomCode ?? 'Unallocated'
      : 'Unallocated',
  };
}
