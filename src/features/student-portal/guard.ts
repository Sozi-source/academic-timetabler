import 'server-only';

import { redirect } from 'next/navigation';

import { isStudentPortalFeatureEnabled } from './controls';
import { getStudentPortalIdentity } from './queries';
import { getStudentPortalSession } from './session';
import type { StudentPortalIdentity } from './types';

export const STUDENT_PROFILE_REQUIRED_HREF = '/student/profile?required=1';

/**
 * True when the student must complete or verify their profile before
 * accessing other student portal routes.
 */
export function isStudentProfileGateActive(student: StudentPortalIdentity): boolean {
  if (!isStudentPortalFeatureEnabled(student.portalControls, 'require_profile_completion')) {
    return false;
  }
  if (!isStudentPortalFeatureEnabled(student.portalControls, 'profile')) {
    return false;
  }

  if (typeof student.profileComplete === 'boolean') {
    return !student.profileComplete;
  }

  return !student.detailsVerifiedAt;
}

/**
 * Enforces an authenticated student session and redirects to the profile
 * completion page whenever required biodata or verification is missing.
 */
export async function requireCompletedStudentPortalAccess(): Promise<{
  session: { id: string; studentId: string };
  student: StudentPortalIdentity;
}> {
  const session = await getStudentPortalSession();
  if (!session) {
    redirect('/student/login');
  }

  const student = await getStudentPortalIdentity(session.studentId);
  if (!student) {
    redirect('/student/login');
  }

  if (isStudentProfileGateActive(student)) {
    redirect(STUDENT_PROFILE_REQUIRED_HREF);
  }

  return { session, student };
}
