import 'server-only';

import { getAcademicPeriods } from '@/features/academic-periods/queries';
import type { AcademicPeriod } from '@/features/academic-periods/types';
import type { AuthenticatedProfile } from '@/features/auth/types';
import { getOrganizationStructure } from '@/features/organization/queries';
import { studentPortalAccessSummary } from '@/features/student-access/domain';
import { getStudentPortalAccessRegister } from '@/features/student-access/queries';
import type { StudentPortalAccessSummary } from '@/features/student-access/types';
import {
  getStudentPortalControlsState,
  type StudentPortalControlsState,
} from '@/features/student-portal/controls-queries';
import { summarizeTrainerAccess } from '@/features/trainer-access/domain';
import { getTrainerAccessRegister } from '@/features/trainer-access/queries';

export interface PortalControlCentreData {
  departmentName: string;
  isSystemAdmin: boolean;
  controlsState: StudentPortalControlsState;
  studentAccess: StudentPortalAccessSummary | null;
  trainerAccess: {
    total: number;
    linked: number;
    ready: number;
    accountRequired: number;
  } | null;
  workspaces: {
    total: number;
    active: number;
  } | null;
  activePeriod: {
    id: string;
    name: string;
    status: AcademicPeriod['status'];
  } | null;
}

export async function getPortalControlCentreData(
  profile: AuthenticatedProfile,
): Promise<PortalControlCentreData> {
  const [
    controlsResult,
    studentAccessResult,
    trainerAccessResult,
    workspacesResult,
    periodsResult,
  ] = await Promise.allSettled([
    getStudentPortalControlsState(profile.activeDepartmentId),
    getStudentPortalAccessRegister(),
    getTrainerAccessRegister(),
    getOrganizationStructure(),
    getAcademicPeriods(),
  ]);

  if (controlsResult.status === 'rejected') {
    throw controlsResult.reason;
  }

  const studentAccess =
    studentAccessResult.status === 'fulfilled'
      ? studentPortalAccessSummary(studentAccessResult.value)
      : null;

  const trainerAccess =
    trainerAccessResult.status === 'fulfilled'
      ? summarizeTrainerAccess(trainerAccessResult.value)
      : null;

  const workspaces =
    workspacesResult.status === 'fulfilled'
      ? {
          total: workspacesResult.value.length,
          active: workspacesResult.value.filter((item) => item.is_active).length,
        }
      : null;

  const periods = periodsResult.status === 'fulfilled' ? periodsResult.value : [];
  const currentPeriod =
    periods.find((period) => period.status === 'active') ?? periods[0] ?? null;

  return {
    departmentName: profile.departmentName || 'Active Department',
    isSystemAdmin: profile.role === 'system_admin',
    controlsState: controlsResult.value,
    studentAccess,
    trainerAccess,
    workspaces,
    activePeriod: currentPeriod
      ? {
          id: currentPeriod.id,
          name: currentPeriod.name,
          status: currentPeriod.status,
        }
      : null,
  };
}
