import { describe, expect, it } from 'vitest';

import { DEFAULT_STUDENT_PORTAL_CONTROLS } from '@/features/student-portal/controls';
import {
  getMissingStudentProfileFields,
  isStudentProfileComplete,
  shouldEnforceStudentProfileCompletion,
  type StudentProfileCompletenessInput,
} from '@/features/student-portal/profile';

function makeCompleteProfile(
  overrides: Partial<StudentProfileCompletenessInput> = {},
): StudentProfileCompletenessInput {
  return {
    fullName: 'Jane Wanjiru Doe',
    kcseIndexNumber: '12345678/001',
    nationalIdNumber: '12345678',
    phoneNumber: '0712345678',
    birthCertificateEntryNumber: '0945123456',
    detailsVerifiedAt: '2026-12-31T10:00:00.000Z',
    ...overrides,
  };
}

describe('Student Profile Completion Login Enforcement', () => {
  it('treats profile as complete only when all required biodata fields and verification timestamp are present', () => {
    expect(isStudentProfileComplete(makeCompleteProfile())).toBe(true);
    expect(getMissingStudentProfileFields(makeCompleteProfile())).toEqual([]);
  });

  it('flags missing verification timestamp even when all biodata fields exist', () => {
    const unverified = makeCompleteProfile({ detailsVerifiedAt: null });
    expect(getMissingStudentProfileFields(unverified)).toEqual([]);
    expect(isStudentProfileComplete(unverified)).toBe(false);
    expect(shouldEnforceStudentProfileCompletion(unverified, DEFAULT_STUDENT_PORTAL_CONTROLS)).toBe(true);
  });

  it('flags missing or whitespace-only biodata fields even if previously verified', () => {
    const missingBirthCert = makeCompleteProfile({ birthCertificateEntryNumber: '   ' });
    expect(getMissingStudentProfileFields(missingBirthCert)).toEqual([
      'Birth Certificate Entry Number',
    ]);
    expect(isStudentProfileComplete(missingBirthCert)).toBe(false);
    expect(
      shouldEnforceStudentProfileCompletion(missingBirthCert, DEFAULT_STUDENT_PORTAL_CONTROLS),
    ).toBe(true);

    const missingMultiple = makeCompleteProfile({
      fullName: '',
      kcseIndexNumber: null,
      nationalIdNumber: '',
      phoneNumber: undefined,
    });
    expect(getMissingStudentProfileFields(missingMultiple)).toEqual([
      'Full Name',
      'KCSE Index Number',
      'National ID Number',
      'Phone Number',
    ]);
    expect(isStudentProfileComplete(missingMultiple)).toBe(false);
  });

  it('does not lock students out when the profile portal page or enforcement rule is disabled by the department', () => {
    const incomplete = makeCompleteProfile({ kcseIndexNumber: null, detailsVerifiedAt: null });
    expect(
      shouldEnforceStudentProfileCompletion(incomplete, {
        ...DEFAULT_STUDENT_PORTAL_CONTROLS,
        profile: false,
      }),
    ).toBe(false);
    expect(
      shouldEnforceStudentProfileCompletion(incomplete, {
        ...DEFAULT_STUDENT_PORTAL_CONTROLS,
        require_profile_completion: false,
      }),
    ).toBe(false);
  });
});
