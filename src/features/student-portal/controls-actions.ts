'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';

import { requireHodAccess } from '@/features/auth/authorization';
import { createAdminClient } from '@/lib/supabase/admin';

import {
  STUDENT_PORTAL_CONTROL_CATALOG,
  type StudentPortalControlsMap,
} from './controls';

export interface SaveStudentPortalControlsResult {
  status: 'success' | 'error';
  message: string;
}

const controlsSchema = z.object({
  my_units: z.boolean(),
  timetable: z.boolean(),
  unit_registration: z.boolean(),
  knec_exams: z.boolean(),
  class_attendance: z.boolean(),
  documents: z.boolean(),
  profile: z.boolean(),
  require_profile_completion: z.boolean(),
  attendance_notice: z.boolean(),
  profile_alert: z.boolean(),
  quick_services: z.boolean(),
  registered_units_card: z.boolean(),
});

const STUDENT_PORTAL_PATHS = [
  '/student',
  '/student/units',
  '/student/timetable',
  '/student/unit-registration',
  '/student/knec',
  '/student/attendance',
  '/student/documents',
  '/student/profile',
] as const;

export async function saveStudentPortalControlsAction(
  input: StudentPortalControlsMap,
): Promise<SaveStudentPortalControlsResult> {
  const profile = await requireHodAccess();

  if (!profile.activeDepartmentId) {
    return {
      status: 'error',
      message: 'No active department is selected for your account.',
    };
  }

  const parsed = controlsSchema.safeParse(input);
  if (!parsed.success) {
    return {
      status: 'error',
      message: 'Invalid portal permission configuration.',
    };
  }

  const nowIso = new Date().toISOString();
  const payload = STUDENT_PORTAL_CONTROL_CATALOG.map((item) => ({
    department_id: profile.activeDepartmentId,
    feature_key: item.key,
    is_enabled: parsed.data[item.key],
    updated_by: profile.id,
    updated_at: nowIso,
  }));

  const admin = createAdminClient();
  const { error } = await admin
    .from('student_portal_feature_controls')
    .upsert(payload, { onConflict: 'department_id,feature_key' });

  if (error) {
    if (error.code === '42P01' || error.code === 'PGRST205') {
      return {
        status: 'error',
        message:
          'Database table student_portal_feature_controls is not pushed yet. Run supabase db push first.',
      };
    }
    return {
      status: 'error',
      message: `Unable to save student portal controls: ${error.message}`,
    };
  }

  revalidatePath('/settings');
  revalidatePath('/students/portal-controls');
  revalidatePath('/students');
  for (const path of STUDENT_PORTAL_PATHS) {
    revalidatePath(path);
  }

  const enabledCount = STUDENT_PORTAL_CONTROL_CATALOG.filter(
    (item) => parsed.data[item.key],
  ).length;

  return {
    status: 'success',
    message: `Saved Student Portal visibility (${enabledCount} of ${STUDENT_PORTAL_CONTROL_CATALOG.length} items visible).`,
  };
}
