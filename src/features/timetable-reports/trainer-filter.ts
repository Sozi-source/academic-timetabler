import type { TimetableReportRow, TimetableReportsData } from './types';

export type TrainerTimetableScope = 'all' | 'department' | 'single';

export interface TrainerTimetableFilter {
  scope: TrainerTimetableScope;
  departmentId?: string | null;
  departmentCode?: string | null;
  departmentName?: string | null;
  trainerId?: string | null;
}

export interface TrainerFilterOption {
  id: string;
  label: string;
  departmentId: string | null;
  departmentName: string | null;
}

export function normalizeTrainerScope(
  value?: string | null,
): TrainerTimetableScope {
  if (value === 'department' || value === 'single') {
    return value;
  }
  return 'all';
}

function trainerMatchesDepartment(
  row: TimetableReportRow,
  departmentId?: string | null,
  departmentName?: string | null,
) {
  if (departmentId && row.trainerDepartmentId) {
    return row.trainerDepartmentId === departmentId;
  }
  const expectedName = departmentName?.trim().toLowerCase();
  const actualHome = row.trainerDepartmentName?.trim().toLowerCase();
  if (expectedName && actualHome) {
    return actualHome === expectedName;
  }
  return false;
}

export function getTrainerFilterOptions(
  data: TimetableReportsData,
): TrainerFilterOption[] {
  return data.byTrainer
    .map((group) => {
      const sample = group.rows[0];
      return {
        id: group.key,
        label: group.label,
        departmentId: sample?.trainerDepartmentId ?? null,
        departmentName: sample?.trainerDepartmentName ?? null,
      };
    })
    .sort((left, right) => left.label.localeCompare(right.label));
}

/**
 * Filters a loaded institution-wide trainer timetable report without mutating
 * the cached source object. Works identically for screen display, DOCX, PDF,
 * and CSV exports.
 */
export function filterTrainerTimetableData(
  data: TimetableReportsData,
  filter: TrainerTimetableFilter,
): TimetableReportsData {
  if (filter.scope === 'all') {
    return data;
  }

  const matchesRow = (row: TimetableReportRow) => {
    if (filter.scope === 'single') {
      return Boolean(filter.trainerId) && row.trainerId === filter.trainerId;
    }
    return trainerMatchesDepartment(row, filter.departmentId, filter.departmentName);
  };

  const filteredRows = data.rows.filter(matchesRow);
  const filteredByTrainer = data.byTrainer.filter((group) => {
    if (filter.scope === 'single') {
      return Boolean(filter.trainerId) && group.key === filter.trainerId;
    }
    const sample = group.rows[0];
    return sample
      ? trainerMatchesDepartment(sample, filter.departmentId, filter.departmentName)
      : false;
  });
  const allowedTrainerIds = new Set(filteredByTrainer.map((group) => group.key));
  const filteredWorkload = data.workload.filter((group) => allowedTrainerIds.has(group.key));
  const totalMinutes = filteredRows.reduce((sum, row) => sum + row.durationMinutes, 0);

  return {
    ...data,
    rows: filteredRows,
    byTrainer: filteredByTrainer,
    workload: filteredWorkload,
    summary: {
      totalSessions: filteredRows.length,
      totalContactHours: Math.round((totalMinutes / 60) * 10) / 10,
      distinctCohorts: new Set(filteredRows.map((row) => row.cohort)).size,
      distinctTrainers: filteredByTrainer.length,
      distinctRooms: new Set(filteredRows.map((row) => row.roomCode).filter(Boolean)).size,
      lockedSessions: filteredRows.filter((row) => row.isLocked).length,
    },
  };
}
