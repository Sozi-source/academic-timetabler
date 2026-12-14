import type { AcademicPeriodStatus } from './types';

export interface WorkingAcademicPeriodSummary {
  id: string;
  code: string;
  name: string;
  status: AcademicPeriodStatus;
  startsOn: string;
  endsOn: string;
}

export interface WorkingAcademicPeriodContext {
  periods: WorkingAcademicPeriodSummary[];
  workingPeriod: WorkingAcademicPeriodSummary | null;
  livePeriod: WorkingAcademicPeriodSummary | null;
  isNonLiveWorkingPeriod: boolean;
  isReadOnlyPeriod: boolean;
}
