import { compareCohortsChronologically } from '@/lib/timetable/cohort-order';
import { formatTrainerNameAndNumber } from '@/lib/timetable/labels';

import type {
  TimetableReportGroup,
  TimetableReportRow,
  TimetableReportsData,
} from './types';
import { formatVenueLabel } from './venue-label';

function roundHours(minutes: number) {
  return Math.round((minutes / 60) * 10) / 10;
}

function sortRows(rows: TimetableReportRow[]) {
  return [...rows].sort((left, right) => {
    if (left.daySequence !== right.daySequence) {
      return left.daySequence - right.daySequence;
    }

    return left.startsAt.localeCompare(right.startsAt);
  });
}

function groupRows(
  rows: TimetableReportRow[],
  keySelector: (row: TimetableReportRow) => string,
  labelSelector: (row: TimetableReportRow) => string,
  secondarySelector?: (row: TimetableReportRow) => string,
): TimetableReportGroup[] {
  const groups = new Map<string, TimetableReportRow[]>();

  for (const row of rows) {
    const key = keySelector(row);
    const current = groups.get(key) ?? [];
    current.push(row);
    groups.set(key, current);
  }

  return [...groups.entries()]
    .map(([key, groupedRows]) => {
      const first = groupedRows[0];
      const totalMinutes = groupedRows.reduce(
        (sum, row) => sum + row.durationMinutes,
        0,
      );

      return {
        key,
        label: labelSelector(first),
        secondaryLabel: secondarySelector?.(first),
        sessionCount: groupedRows.length,
        contactHours: roundHours(totalMinutes),
        rows: sortRows(groupedRows),
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));
}

function groupByParticipatingCohort(
  rows: TimetableReportRow[],
): TimetableReportGroup[] {
  const buckets = new Map<string, {
    label: string;
    rowsBySession: Map<string, TimetableReportRow>;
    ownerSize: number | null;
  }>();

  for (const row of rows) {
    const participants = row.participantCohorts.length > 0
      ? row.participantCohorts
      : [{ id: row.cohort, code: row.cohort, name: row.cohort }];

    for (const participant of participants) {
      const label = participant.name || participant.code || row.cohort;
      const key = label.trim().toLowerCase();
      const bucket = buckets.get(key) ?? {
        label,
        rowsBySession: new Map<string, TimetableReportRow>(),
        ownerSize: null,
      };
      bucket.rowsBySession.set(row.sessionId, row);
      if (row.cohort.trim().toLowerCase() === key && bucket.ownerSize === null) {
        bucket.ownerSize = row.cohortSize;
      }
      buckets.set(key, bucket);
    }
  }

  return [...buckets.entries()]
    .map(([key, bucket]) => {
      const groupedRows = sortRows([...bucket.rowsBySession.values()]);
      const totalMinutes = groupedRows.reduce((sum, row) => sum + row.durationMinutes, 0);
      const size = bucket.ownerSize ?? groupedRows[0]?.cohortSize ?? 0;

      return {
        key,
        label: bucket.label,
        secondaryLabel: `${size} learners`,
        sessionCount: groupedRows.length,
        contactHours: roundHours(totalMinutes),
        rows: groupedRows,
      };
    })
    .sort((left, right) => compareCohortsChronologically(left.label, right.label));
}

export function buildTimetableReports(
  rows: TimetableReportRow[],
): TimetableReportsData {
  const sortedRows = sortRows(rows);
  const totalMinutes = rows.reduce(
    (sum, row) => sum + row.durationMinutes,
    0,
  );

  const assignedRows = rows.filter(
    (row): row is TimetableReportRow & { trainerId: string } => Boolean(row.trainerId),
  );

  const byCohort = groupByParticipatingCohort(rows);

  const byTrainer = groupRows(
    assignedRows,
    (row) => row.trainerId,
    (row) => formatTrainerNameAndNumber(row.trainer, row.trainerStaffNumber),
  ).map((group) => {
    const targetHours = group.rows[0]?.trainerTargetHours ?? 0;
    return {
      ...group,
      targetHours,
      extraHours: Math.max(0, roundHours((group.contactHours - targetHours) * 10)),
    };
  });

  return {
    rows: sortedRows,
    summary: {
      totalSessions: rows.length,
      totalContactHours: roundHours(totalMinutes),
      distinctCohorts: byCohort.length,
      distinctTrainers: new Set(assignedRows.map((row) => row.trainerId)).size,
      distinctRooms: new Set(rows.map((row) => row.roomCode).filter(Boolean)).size,
      lockedSessions: rows.filter((row) => row.isLocked).length,
    },
    byCohort,
    byTrainer,
    byRoom: groupRows(
      rows,
      (row) => row.roomCode ?? 'UNASSIGNED',
      (row) => formatVenueLabel(row.roomCode, row.roomName),
    ),
    workload: [...byTrainer].sort((left, right) => {
      if (right.contactHours !== left.contactHours) {
        return right.contactHours - left.contactHours;
      }

      return left.label.localeCompare(right.label);
    }),
  };
}
