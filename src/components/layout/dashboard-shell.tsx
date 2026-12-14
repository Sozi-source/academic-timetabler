'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

import type { WorkingAcademicPeriodContext } from '@/features/academic-periods/working-period-types';
import type { AuthenticatedProfile } from '@/features/auth/types';

import { AssessmentShell } from './assessment-shell';
import { PlatformShell } from './platform-shell';
import { StudentShell } from './student-shell';
import { TimetableShell } from './timetable-shell';
import { WorkingSemesterProvider } from './working-semester-context';

interface DashboardShellProps {
  profile: AuthenticatedProfile;
  workingPeriodContext?: WorkingAcademicPeriodContext;
  children: ReactNode;
}

const DEFAULT_WORKING_PERIOD_CONTEXT: WorkingAcademicPeriodContext = {
  periods: [],
  workingPeriod: null,
  livePeriod: null,
  isNonLiveWorkingPeriod: false,
  isReadOnlyPeriod: false,
};

export function DashboardShell({
  profile,
  workingPeriodContext = DEFAULT_WORKING_PERIOD_CONTEXT,
  children,
}: DashboardShellProps) {
  const pathname = usePathname();

  const shell = pathname.startsWith('/timetable') ? (
    <TimetableShell profile={profile}>{children}</TimetableShell>
  ) : pathname.startsWith('/students') ? (
    <StudentShell profile={profile}>{children}</StudentShell>
  ) : pathname.startsWith('/assessment') ? (
    <AssessmentShell profile={profile}>{children}</AssessmentShell>
  ) : (
    <PlatformShell profile={profile}>{children}</PlatformShell>
  );

  return (
    <WorkingSemesterProvider value={workingPeriodContext}>
      {shell}
    </WorkingSemesterProvider>
  );
}
