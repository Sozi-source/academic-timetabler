import { describe, expect, it } from 'vitest';

import {
  DEFAULT_STUDENT_PORTAL_CONTROLS,
  STUDENT_PORTAL_CONTROL_CATALOG,
  buildAllEnabledControlsPreset,
  buildKnecFocusControlsPreset,
  buildStudentPortalControlsMap,
  isStudentPortalFeatureEnabled,
  isValidStudentPortalFeatureKey,
} from '@/features/student-portal/controls';

describe('Student Portal Visibility & Permission Controls', () => {
  it('defaults to hiding class_attendance navigation while keeping core portal features enabled', () => {
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.class_attendance).toBe(false);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.knec_exams).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.my_units).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.timetable).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.unit_registration).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.documents).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.profile).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.require_profile_completion).toBe(true);
    expect(DEFAULT_STUDENT_PORTAL_CONTROLS.attendance_notice).toBe(true);
  });

  it('merges persisted department feature flags over defaults and ignores unknown keys', () => {
    const merged = buildStudentPortalControlsMap([
      { feature_key: 'class_attendance', is_enabled: true },
      { feature_key: 'timetable', is_enabled: false },
      { feature_key: 'attendance_notice', is_enabled: false },
      { feature_key: 'unknown_legacy_flag', is_enabled: false },
    ]);

    expect(merged.class_attendance).toBe(true);
    expect(merged.timetable).toBe(false);
    expect(merged.attendance_notice).toBe(false);
    expect(merged.knec_exams).toBe(true);
    expect(isValidStudentPortalFeatureKey('class_attendance')).toBe(true);
    expect(isValidStudentPortalFeatureKey('unknown_legacy_flag')).toBe(false);
  });

  it('resolves feature enablement safely when controls map is omitted', () => {
    expect(isStudentPortalFeatureEnabled(undefined, 'knec_exams')).toBe(true);
    expect(isStudentPortalFeatureEnabled(null, 'class_attendance')).toBe(false);
    expect(
      isStudentPortalFeatureEnabled({ ...DEFAULT_STUDENT_PORTAL_CONTROLS, documents: false }, 'documents'),
    ).toBe(false);
  });

  it('provides a KNEC Registration Focus preset that hides non-urgent items while keeping KNEC & Profile visible', () => {
    const knecFocus = buildKnecFocusControlsPreset();

    expect(knecFocus.knec_exams).toBe(true);
    expect(knecFocus.profile).toBe(true);
    expect(knecFocus.require_profile_completion).toBe(true);
    expect(knecFocus.profile_alert).toBe(true);
    expect(knecFocus.quick_services).toBe(true);

    expect(knecFocus.class_attendance).toBe(false);
    expect(knecFocus.attendance_notice).toBe(false);
    expect(knecFocus.timetable).toBe(false);
    expect(knecFocus.my_units).toBe(false);
    expect(knecFocus.unit_registration).toBe(false);
    expect(knecFocus.documents).toBe(false);
    expect(knecFocus.registered_units_card).toBe(false);
  });

  it('provides a Show All preset covering every item in the control catalog', () => {
    const allEnabled = buildAllEnabledControlsPreset();
    for (const def of STUDENT_PORTAL_CONTROL_CATALOG) {
      expect(allEnabled[def.key]).toBe(true);
    }
  });
});
