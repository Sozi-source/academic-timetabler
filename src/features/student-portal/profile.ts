import { z } from 'zod';

import {
  isStudentPortalFeatureEnabled,
  type StudentPortalControlsMap,
} from './controls';

export const studentProfileSchema = z.object({
  fullName: z.string().trim().min(2, 'Enter your full name.').max(180),
  kcseIndexNumber: z
    .string()
    .trim()
    .min(11, 'KCSE index number is required (e.g. 12345678/001).')
    .refine(
      (value) => /^(\d{8}\/\d{3}|\d{11})$/.test(value.replace(/\s+/g, '')),
      'Enter a valid KCSE index number (12345678/001 or 11 digits).',
    ),
  nationalIdNumber: z
    .string()
    .trim()
    .min(7, 'National ID number must contain at least 7 digits.')
    .refine(
      (value) => /^\d{7,30}$/.test(value.replace(/\s+/g, '')),
      'National ID must contain 7 to 30 digits (numbers only).',
    ),
  phoneNumber: z
    .string()
    .trim()
    .min(7, 'Phone number is required (7–30 characters).')
    .max(30),
  birthCertificateEntryNumber: z
    .string()
    .trim()
    .min(4, 'Birth certificate entry number is required.')
    .max(40),
  email: z.string().trim().email('Enter a valid email address.').max(254).optional().or(z.literal('')),
});

export interface StudentProfileCompletenessInput {
  fullName?: string | null;
  kcseIndexNumber?: string | null;
  nationalIdNumber?: string | null;
  phoneNumber?: string | null;
  birthCertificateEntryNumber?: string | null;
  detailsVerifiedAt?: string | null;
}

export function getMissingKnecBiodataFields(profile: {
  kcseIndexNumber?: string | null;
  nationalIdNumber?: string | null;
  phoneNumber?: string | null;
  birthCertificateEntryNumber?: string | null;
} | null | undefined): string[] {
  const missing: string[] = [];
  if (!profile?.kcseIndexNumber?.trim()) missing.push('KCSE Index Number');
  if (!profile?.nationalIdNumber?.trim()) missing.push('National ID Number');
  if (!profile?.phoneNumber?.trim()) missing.push('Phone Number');
  if (!profile?.birthCertificateEntryNumber?.trim()) missing.push('Birth Certificate Entry Number');
  return missing;
}

/**
 * Returns every required profile/biodata field missing from a student's record.
 */
export function getMissingStudentProfileFields(
  profile: StudentProfileCompletenessInput | null | undefined,
): string[] {
  const missing: string[] = [];
  if (!profile?.fullName?.trim()) missing.push('Full Name');
  missing.push(...getMissingKnecBiodataFields(profile));
  return missing;
}

/**
 * True only when all required biodata fields are populated and the student
 * has confirmed/verified their profile details.
 */
export function isStudentProfileComplete(
  profile: StudentProfileCompletenessInput | null | undefined,
): boolean {
  if (!profile) return false;
  if (!profile.detailsVerifiedAt) return false;
  return getMissingStudentProfileFields(profile).length === 0;
}

/**
 * Enforces profile completion only when the department has enabled profile
 * completion enforcement and the Student Profile portal page is accessible.
 */
export function shouldEnforceStudentProfileCompletion(
  profile: StudentProfileCompletenessInput | null | undefined,
  portalControls?: Partial<StudentPortalControlsMap> | null,
): boolean {
  if (!isStudentPortalFeatureEnabled(portalControls, 'require_profile_completion')) {
    return false;
  }
  if (!isStudentPortalFeatureEnabled(portalControls, 'profile')) {
    return false;
  }
  return !isStudentProfileComplete(profile);
}
