import { describe, expect, it } from 'vitest';

import { studentImportBaseSchema } from '@/features/imports/students/validation';
import { studentProfileSchema } from '@/features/student-portal/profile';

function makeProfilePayload(nationalIdNumber: string) {
  return {
    fullName: 'Jane Wanjiru Doe',
    kcseIndexNumber: '12345678/001',
    nationalIdNumber,
    phoneNumber: '0712345678',
    birthCertificateEntryNumber: '0945123456',
    email: 'jane@example.com',
  };
}

function makeImportPayload(nationalIdNumber?: string) {
  return {
    admissionNumber: 'CND/J-5678/IC/26',
    fullName: 'Jane Wanjiru Doe',
    lifecycleStatus: 'active',
    academicPhase: 'in_class',
    nationalIdNumber,
  };
}

describe('student National ID validation', () => {
  it('accepts 7, 8, 9, 10, and longer numeric National IDs on student profile', () => {
    for (const id of ['1234567', '12345678', '123456789', '1234567890', '1234 5678 9012']) {
      const parsed = studentProfileSchema.safeParse(makeProfilePayload(id));
      expect(parsed.success).toBe(true);
    }
  });

  it('rejects National IDs that are too short, non-numeric, or exceed 30 digits on student profile', () => {
    for (const invalidId of ['123456', '1234567A', '1'.repeat(31)]) {
      const parsed = studentProfileSchema.safeParse(makeProfilePayload(invalidId));
      expect(parsed.success).toBe(false);
    }
  });

  it('accepts 7+ digit National IDs in student import validation while remaining optional', () => {
    expect(studentImportBaseSchema.safeParse(makeImportPayload(undefined)).success).toBe(true);
    expect(studentImportBaseSchema.safeParse(makeImportPayload('')).success).toBe(true);
    expect(studentImportBaseSchema.safeParse(makeImportPayload('123456789')).success).toBe(true);
    expect(studentImportBaseSchema.safeParse(makeImportPayload('123456789012')).success).toBe(true);
    expect(studentImportBaseSchema.safeParse(makeImportPayload('123456')).success).toBe(false);
    expect(studentImportBaseSchema.safeParse(makeImportPayload('1234567X')).success).toBe(false);
  });
});
