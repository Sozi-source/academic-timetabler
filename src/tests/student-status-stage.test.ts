import { describe, expect, it } from 'vitest';

import {
  formatStudentStage,
  getStudentStageLabel,
  getStudentStatusLabel,
} from '@/features/students/student-status-stage';
import type { StudentRow } from '@/features/students/types';

describe('student status and stage display', () => {
  it.each([
    [1, 'Y1S1'],
    [2, 'Y1S2'],
    [3, 'Y1S3'],
    [4, 'Y2S1'],
    [5, 'Y2S2'],
    [6, 'Y2S3'],
    [7, 'Y3S1'],
    [8, 'Y3S2'],
    [9, 'Y3S3'],
  ])(
    'formats stage %i as %s',
    (stage, expected) => {
      expect(formatStudentStage(stage)).toBe(expected);
    },
  );

  it('uses the clear activity/lifecycle status', () => {
    expect(
      getStudentStatusLabel('active', 'in_class'),
    ).toBe('In class');

    expect(
      getStudentStatusLabel('active', 'attachment'),
    ).toBe('On attachment');

    expect(
      getStudentStatusLabel(
        'active',
        'clinical_rotation',
      ),
    ).toBe('Clinical rotation');

    expect(
      getStudentStatusLabel(
        'completed',
        'awaiting_graduation',
      ),
    ).toBe('Awaiting graduation');

    expect(
      getStudentStatusLabel('graduated', 'graduated'),
    ).toBe('Graduated');
  });

  it('hides stale period 1 placeholder as — on completed cohorts with no stage', () => {
    const student = {
      current_stage_sequence_number: null,
      current_cohort: {
        code: 'DHN-JAN-MAR-2024',
        name: 'DHN Jan-Mar 2024',
        status: 'completed',
        current_academic_period_number: 1,
      },
    } as unknown as StudentRow;

    expect(getStudentStageLabel(student)).toBe('—');
  });
});
