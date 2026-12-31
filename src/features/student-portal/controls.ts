export type StudentPortalFeatureKey =
  | 'my_units'
  | 'timetable'
  | 'unit_registration'
  | 'knec_exams'
  | 'class_attendance'
  | 'documents'
  | 'profile'
  | 'require_profile_completion'
  | 'attendance_notice'
  | 'profile_alert'
  | 'quick_services'
  | 'registered_units_card';

export type StudentPortalControlsMap = Record<StudentPortalFeatureKey, boolean>;

export interface StudentPortalControlDefinition {
  key: StudentPortalFeatureKey;
  label: string;
  description: string;
  category: 'navigation' | 'dashboard' | 'policy';
  href?: string;
  defaultEnabled: boolean;
  recommendedDuringKnec: boolean;
}

export const STUDENT_PORTAL_CONTROL_CATALOG: readonly StudentPortalControlDefinition[] = [
  {
    key: 'knec_exams',
    label: 'KNEC Exams & Booking',
    description: 'Allows students to view KNEC progress, submit exam bookings, and download registration forms.',
    category: 'navigation',
    href: '/student/knec',
    defaultEnabled: true,
    recommendedDuringKnec: true,
  },
  {
    key: 'unit_registration',
    label: 'Semester Unit Registration',
    description: 'Unit registration preview, submission status, and printable registration form.',
    category: 'navigation',
    href: '/student/unit-registration',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
  {
    key: 'my_units',
    label: 'My Units',
    description: 'Registered curriculum units list, My Units metric card, and Dashboard units summary.',
    category: 'navigation',
    href: '/student/units',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
  {
    key: 'timetable',
    label: 'Class Timetable',
    description: 'Weekly class timetable schedule, Timetable metric card, and bottom navigation shortcut.',
    category: 'navigation',
    href: '/student/timetable',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
  {
    key: 'class_attendance',
    label: 'Class Attendance',
    description: 'Student class attendance register page and Attendance sidebar navigation item.',
    category: 'navigation',
    href: '/student/attendance',
    defaultEnabled: false,
    recommendedDuringKnec: false,
  },
  {
    key: 'documents',
    label: 'Learning Documents',
    description: 'Published course outlines, schemes of work, and learning resources.',
    category: 'navigation',
    href: '/student/documents',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
  {
    key: 'profile',
    label: 'Student Profile & Biodata',
    description: 'Contact details, KCSE index, National ID, phone, and Birth Certificate entry verification.',
    category: 'navigation',
    href: '/student/profile',
    defaultEnabled: true,
    recommendedDuringKnec: true,
  },
  {
    key: 'require_profile_completion',
    label: 'Enforce Profile & Biodata Completion',
    description:
      'Requires students with missing biodata or unverified profiles to complete Student Profile on login before accessing other portal sections.',
    category: 'policy',
    href: '/student/profile',
    defaultEnabled: true,
    recommendedDuringKnec: true,
  },
  {
    key: 'profile_alert',
    label: 'Profile Verification & Biodata Banner',
    description: 'Amber reminder banner on Student Home prompting missing KNEC biodata or profile verification.',
    category: 'dashboard',
    defaultEnabled: true,
    recommendedDuringKnec: true,
  },
  {
    key: 'attendance_notice',
    label: 'Attendance / Missed Lessons Notice',
    description: 'Missed lessons warning banner and absent session details dialog on Student Home.',
    category: 'dashboard',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
  {
    key: 'quick_services',
    label: 'Quick Services Grid',
    description: 'Quick-action shortcut cards on Student Home for enabled portal sections.',
    category: 'dashboard',
    defaultEnabled: true,
    recommendedDuringKnec: true,
  },
  {
    key: 'registered_units_card',
    label: 'Registered Units Summary Card',
    description: 'Bottom preview table listing up to 5 registered semester units on Student Home.',
    category: 'dashboard',
    defaultEnabled: true,
    recommendedDuringKnec: false,
  },
] as const;

export const DEFAULT_STUDENT_PORTAL_CONTROLS: StudentPortalControlsMap = {
  my_units: true,
  timetable: true,
  unit_registration: true,
  knec_exams: true,
  class_attendance: false,
  documents: true,
  profile: true,
  require_profile_completion: true,
  attendance_notice: true,
  profile_alert: true,
  quick_services: true,
  registered_units_card: true,
};

export interface StoredStudentPortalControlRow {
  feature_key: string;
  is_enabled: boolean;
  updated_at?: string | null;
}

export function isValidStudentPortalFeatureKey(value: string): value is StudentPortalFeatureKey {
  return Object.prototype.hasOwnProperty.call(DEFAULT_STUDENT_PORTAL_CONTROLS, value);
}

/**
 * Merges persisted department feature flags over safe defaults.
 */
export function buildStudentPortalControlsMap(
  rows: readonly StoredStudentPortalControlRow[] | null | undefined,
): StudentPortalControlsMap {
  const result: StudentPortalControlsMap = { ...DEFAULT_STUDENT_PORTAL_CONTROLS };
  if (!rows) return result;

  for (const row of rows) {
    if (isValidStudentPortalFeatureKey(row.feature_key)) {
      result[row.feature_key] = Boolean(row.is_enabled);
    }
  }
  return result;
}

export function isStudentPortalFeatureEnabled(
  controls: Partial<StudentPortalControlsMap> | null | undefined,
  key: StudentPortalFeatureKey,
): boolean {
  if (!controls) {
    return DEFAULT_STUDENT_PORTAL_CONTROLS[key];
  }
  const value = controls[key];
  return typeof value === 'boolean' ? value : DEFAULT_STUDENT_PORTAL_CONTROLS[key];
}

export function buildKnecFocusControlsPreset(): StudentPortalControlsMap {
  const next = { ...DEFAULT_STUDENT_PORTAL_CONTROLS };
  for (const def of STUDENT_PORTAL_CONTROL_CATALOG) {
    next[def.key] = def.recommendedDuringKnec;
  }
  return next;
}

export function buildAllEnabledControlsPreset(): StudentPortalControlsMap {
  const next = { ...DEFAULT_STUDENT_PORTAL_CONTROLS };
  for (const def of STUDENT_PORTAL_CONTROL_CATALOG) {
    next[def.key] = true;
  }
  return next;
}
