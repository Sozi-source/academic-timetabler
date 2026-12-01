import 'server-only';

import { createAdminClient } from '@/lib/supabase/admin';

import {
  DEFAULT_STUDENT_PORTAL_CONTROLS,
  buildStudentPortalControlsMap,
  type StoredStudentPortalControlRow,
  type StudentPortalControlsMap,
} from './controls';

export interface StudentPortalControlsState {
  controls: StudentPortalControlsMap;
  lastUpdatedAt: string | null;
  tableAvailable: boolean;
}

function isMissingControlsTableError(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST205') return true;
  const msg = (error.message ?? '').toLowerCase();
  return msg.includes('student_portal_feature_controls') && (msg.includes('does not exist') || msg.includes('schema cache'));
}

export async function getStudentPortalControlsState(
  departmentId: string | null | undefined,
): Promise<StudentPortalControlsState> {
  if (!departmentId) {
    return {
      controls: { ...DEFAULT_STUDENT_PORTAL_CONTROLS },
      lastUpdatedAt: null,
      tableAvailable: true,
    };
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from('student_portal_feature_controls')
    .select('feature_key, is_enabled, updated_at')
    .eq('department_id', departmentId);

  if (error) {
    if (isMissingControlsTableError(error)) {
      return {
        controls: { ...DEFAULT_STUDENT_PORTAL_CONTROLS },
        lastUpdatedAt: null,
        tableAvailable: false,
      };
    }
    throw new Error(`Unable to load student portal controls: ${error.message}`);
  }

  const rows = (data ?? []) as StoredStudentPortalControlRow[];
  const controls = buildStudentPortalControlsMap(rows);

  let lastUpdatedAt: string | null = null;
  for (const row of rows) {
    if (row.updated_at && (!lastUpdatedAt || row.updated_at > lastUpdatedAt)) {
      lastUpdatedAt = row.updated_at;
    }
  }

  return {
    controls,
    lastUpdatedAt,
    tableAvailable: true,
  };
}

export async function getStudentPortalControlsForDepartment(
  departmentId: string | null | undefined,
): Promise<StudentPortalControlsMap> {
  const state = await getStudentPortalControlsState(departmentId);
  return state.controls;
}
