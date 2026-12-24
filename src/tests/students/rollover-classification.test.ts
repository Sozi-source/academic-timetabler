import { describe, expect, it } from 'vitest';

import {
  classifyRolloverCandidates,
  isCohortCompletedOrExpired,
  type RolloverStageRef,
  type RolloverStudentInput,
} from '@/features/students/rollover-classification';

const STAGES: RolloverStageRef[] = [
  { id: 'st-1', programmeId: 'prog-cnd', code: 'Y1S1', name: 'Year 1 Sem 1', sequenceNumber: 1 },
  { id: 'st-2', programmeId: 'prog-cnd', code: 'Y1S2', name: 'Year 1 Sem 2', sequenceNumber: 2 },
  { id: 'st-3', programmeId: 'prog-cnd', code: 'Y1S3', name: 'Attachment', sequenceNumber: 3 },
  { id: 'st-4', programmeId: 'prog-cnd', code: 'Y2S1', name: 'Year 2 Sem 1', sequenceNumber: 4 },
  { id: 'st-5', programmeId: 'prog-cnd', code: 'Y2S2', name: 'Final Attachment', sequenceNumber: 5 },
];

const PERIOD = {
  activePeriodStartsOn: '2027-01-04',
  activePeriodEndsOn: '2027-04-09',
  todayIso: '2026-12-24',
};

function makeStudent(overrides: Partial<RolloverStudentInput>): RolloverStudentInput {
  return {
    id: '00000000-0000-4000-8000-000000000001',
    admissionNumber: 'CND/2025/001',
    fullName: 'Alice Student',
    programmeId: 'prog-cnd',
    programmeCode: 'CND',
    programmeName: 'Certificate in Nutrition & Dietetics',
    cohortId: 'coh-1',
    cohortCode: 'CND-2025-SEP',
    cohortName: 'CND Sep 2025',
    cohortStatus: 'active',
    cohortExpectedCompletionDate: '2027-08-31',
    currentStageId: 'st-5',
    lifecycleStatus: 'active',
    academicPhase: 'attachment',
    referredUnitCount: 0,
    expectedResumeDate: null,
    ...overrides,
  };
}

describe('isCohortCompletedOrExpired', () => {
  it('detects completed and archived cohorts', () => {
    expect(isCohortCompletedOrExpired('completed', '2028-01-01', '2027-01-04')).toBe(true);
    expect(isCohortCompletedOrExpired('archived', '2028-01-01', '2027-01-04')).toBe(true);
  });

  it('detects active cohorts whose expected completion predates period start', () => {
    expect(isCohortCompletedOrExpired('active', '2026-12-18', '2027-01-04')).toBe(true);
    expect(isCohortCompletedOrExpired('active', '2027-04-09', '2027-01-04')).toBe(false);
    expect(isCohortCompletedOrExpired('active', null, '2027-01-04')).toBe(false);
  });
});

describe('classifyRolloverCandidates', () => {
  it('routes final-stage attachment students to completion and unchecks referred students', () => {
    const clean = makeStudent({ id: 's-1', fullName: 'Clean Student', referredUnitCount: 0 });
    const referred = makeStudent({ id: 's-2', fullName: 'Referred Student', referredUnitCount: 2 });

    const result = classifyRolloverCandidates([clean, referred], STAGES, PERIOD);

    expect(result.finalAttachmentCandidates).toHaveLength(2);
    expect(result.finalAttachmentCandidates.find((c) => c.studentId === 's-1')?.defaultSelected).toBe(true);
    expect(result.finalAttachmentCandidates.find((c) => c.studentId === 's-2')?.defaultSelected).toBe(false);
    expect(result.returningAttachmentCandidates).toHaveLength(0);
  });

  it('routes attachment students in a completed cohort to final attachment even if stage is behind', () => {
    const expired = makeStudent({
      id: 's-exp',
      currentStageId: 'st-3',
      cohortStatus: 'completed',
      cohortExpectedCompletionDate: '2026-12-18',
    });

    const result = classifyRolloverCandidates([expired], STAGES, PERIOD);

    expect(result.finalAttachmentCandidates).toHaveLength(1);
    expect(result.finalAttachmentCandidates[0]?.reasonLabel).toContain('Cohort ended');
    expect(result.staleCohortActiveCount).toBe(1);
  });

  it('routes on-schedule intermediate attachment students to returning with next stage', () => {
    const chnStages: RolloverStageRef[] = [
      { id: 'chn-4', programmeId: 'prog-chn', code: 'Y2S1', name: 'Year 2 Sem 1', sequenceNumber: 4 },
      { id: 'chn-5', programmeId: 'prog-chn', code: 'Y2S2', name: 'Year 2 Sem 2', sequenceNumber: 5 },
      { id: 'chn-6', programmeId: 'prog-chn', code: 'Y2S3', name: 'Year 2 Sem 3', sequenceNumber: 6 },
    ];
    const mid = makeStudent({
      id: 's-mid',
      programmeId: 'prog-chn',
      programmeCode: 'CHN',
      currentStageId: 'chn-4',
      academicPhase: 'attachment',
    });

    const result = classifyRolloverCandidates([mid], chnStages, PERIOD);

    expect(result.returningAttachmentCandidates).toHaveLength(1);
    expect(result.returningAttachmentCandidates[0]?.currentStageCode).toBe('Y2S1');
    expect(result.returningAttachmentCandidates[0]?.nextStageCode).toBe('Y2S2');
    expect(result.returningAttachmentCandidates[0]?.offScheduleAttachment).toBe(false);
    expect(result.returningAttachmentCandidates[0]?.defaultSelected).toBe(true);
  });

  it('does not flag ended-cohort students with null stage as off-schedule', () => {
    const legacy = makeStudent({
      id: 's-legacy',
      programmeId: 'prog-dhn',
      programmeCode: 'DHN',
      currentStageId: null,
      cohortStatus: 'completed',
      cohortExpectedCompletionDate: '2025-01-01',
    });

    const result = classifyRolloverCandidates([legacy], STAGES, PERIOD);

    expect(result.finalAttachmentCandidates).toHaveLength(1);
    expect(result.finalAttachmentCandidates[0]?.offScheduleAttachment).toBe(false);
    expect(result.finalAttachmentCandidates[0]?.defaultSelected).toBe(true);
    expect(result.finalAttachmentCandidates[0]?.reasonLabel).toBe('Cohort ended');
  });

  it('flags off-schedule attachment students (e.g. missed attachment taken later) and leaves them unchecked', () => {
    const dndStages: RolloverStageRef[] = [
      { id: 'dnd-4', programmeId: 'prog-dnd', code: 'Y2S1', name: 'Year 2 Sem 1', sequenceNumber: 4 },
      { id: 'dnd-5', programmeId: 'prog-dnd', code: 'Y2S2', name: 'Year 2 Sem 2', sequenceNumber: 5 },
      { id: 'dnd-9', programmeId: 'prog-dnd', code: 'Y3S3', name: 'Year 3 Sem 3', sequenceNumber: 9 },
    ];
    const benson = makeStudent({
      id: 's-benson',
      programmeId: 'prog-dnd',
      programmeCode: 'DND',
      currentStageId: 'dnd-4',
      academicPhase: 'attachment',
    });

    const result = classifyRolloverCandidates([benson], dndStages, PERIOD);

    expect(result.returningAttachmentCandidates).toHaveLength(1);
    expect(result.returningAttachmentCandidates[0]?.offScheduleAttachment).toBe(true);
    expect(result.returningAttachmentCandidates[0]?.defaultSelected).toBe(false);
    expect(result.returningAttachmentCandidates[0]?.reasonLabel).toContain('Y2S2, Y3S3');
  });

  it('flags active in-class students from ended cohorts without pre-selecting them', () => {
    const inClassEnded = makeStudent({
      id: 's-in-class',
      academicPhase: 'in_class',
      cohortStatus: 'completed',
      cohortExpectedCompletionDate: '2026-12-18',
    });

    const result = classifyRolloverCandidates([inClassEnded], STAGES, PERIOD);

    expect(result.expiredCohortInClassCandidates).toHaveLength(1);
    expect(result.expiredCohortInClassCandidates[0]?.defaultSelected).toBe(false);
    expect(result.staleCohortActiveCount).toBe(1);
  });

  it('flags only deferred students whose expected resumption falls in or before the active period', () => {
    const due = makeStudent({
      id: 's-due',
      lifecycleStatus: 'deferred',
      academicPhase: 'deferred',
      expectedResumeDate: '2027-01-10',
    });
    const future = makeStudent({
      id: 's-future',
      lifecycleStatus: 'deferred',
      academicPhase: 'deferred',
      expectedResumeDate: '2027-05-15',
    });
    const completed = makeStudent({
      id: 's-done',
      lifecycleStatus: 'completed',
      academicPhase: 'awaiting_graduation',
      cohortStatus: 'completed',
    });

    const result = classifyRolloverCandidates([due, future, completed], STAGES, PERIOD);

    expect(result.deferredReviewCandidates).toHaveLength(1);
    expect(result.deferredReviewCandidates[0]?.studentId).toBe('s-due');
    expect(result.deferredReviewCandidates[0]?.defaultSelected).toBe(false);
    expect(result.totalPendingAttention).toBe(1);
    expect(result.staleCohortActiveCount).toBe(0);
  });
});
