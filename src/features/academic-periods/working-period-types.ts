import type { AcademicPeriodStatus } from './types';

export interface WorkingAcademicPeriodSummary {
  id: string;
  code: string;
  name: string;
  status: AcademicPeriodStatus;
  startsOn: string;
  endsOn: string;
  sequenceNumber?: number;
  academicYearId?: string;
  academicYearName?: string;
  academicYearStartsOn?: string;
  academicYearStatus?: AcademicPeriodStatus;
}

export interface WorkingAcademicPeriodContext {
  periods: WorkingAcademicPeriodSummary[];
  workingPeriod: WorkingAcademicPeriodSummary | null;
  livePeriod: WorkingAcademicPeriodSummary | null;
  isNonLiveWorkingPeriod: boolean;
  isReadOnlyPeriod: boolean;
}
