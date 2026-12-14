'use client';

import { createContext, useContext, type ReactNode } from 'react';

import type { WorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-types';

const EMPTY_WORKING_PERIOD_CONTEXT: WorkingAcademicPeriodContext = {
  periods: [],
  workingPeriod: null,
  livePeriod: null,
  isNonLiveWorkingPeriod: false,
  isReadOnlyPeriod: false,
};

const WorkingSemesterContext = createContext<WorkingAcademicPeriodContext>(
  EMPTY_WORKING_PERIOD_CONTEXT,
);

export function WorkingSemesterProvider({
  value,
  children,
}: {
  value: WorkingAcademicPeriodContext;
  children: ReactNode;
}) {
  return (
    <WorkingSemesterContext.Provider value={value}>
      {children}
    </WorkingSemesterContext.Provider>
  );
}

export function useWorkingSemester() {
  return useContext(WorkingSemesterContext);
}
