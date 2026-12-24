export interface RolloverStageRef {
  id: string;
  programmeId: string;
  code: string;
  name: string;
  sequenceNumber: number;
}

export interface RolloverStudentInput {
  id: string;
  admissionNumber: string;
  fullName: string;
  programmeId: string;
  programmeCode: string;
  programmeName: string;
  cohortId: string | null;
  cohortCode: string;
  cohortName: string;
  cohortStatus: string | null;
  cohortExpectedCompletionDate: string | null;
  currentStageId: string | null;
  lifecycleStatus: string;
  academicPhase: string | null;
  referredUnitCount: number;
  expectedResumeDate: string | null;
}

/**
 * Authoritative programme attachment stages confirmed by the department.
 * Individual students may legitimately be on attachment off-schedule (e.g.
 * missed an earlier attachment due to deferral), so off-schedule rows are
 * flagged and left unchecked for explicit HOD review.
 */
export const PROGRAMME_ATTACHMENT_STAGE_CODES: Record<string, readonly string[]> = {
  CHN: ['Y2S1'],
  CND: ['Y2S2'],
  DHN: ['Y2S1', 'Y3S3'],
  DND: ['Y2S2', 'Y3S3'],
  DNDT: ['Y2S1'],
};

export interface RolloverCandidate {
  studentId: string;
  admissionNumber: string;
  fullName: string;
  programmeCode: string;
  programmeName: string;
  cohortId: string | null;
  cohortCode: string;
  cohortName: string;
  cohortStatus: string | null;
  cohortExpectedCompletionDate: string | null;
  currentStageCode: string | null;
  nextStageCode: string | null;
  nextStageName: string | null;
  reasonLabel: string;
  referredUnitCount: number;
  expectedResumeDate: string | null;
  offScheduleAttachment: boolean;
  defaultSelected: boolean;
}

export interface RolloverClassification {
  finalAttachmentCandidates: RolloverCandidate[];
  returningAttachmentCandidates: RolloverCandidate[];
  expiredCohortInClassCandidates: RolloverCandidate[];
  deferredReviewCandidates: RolloverCandidate[];
  totalPendingAttention: number;
  staleCohortActiveCount: number;
}

export interface RolloverPeriodContext {
  activePeriodStartsOn: string | null;
  activePeriodEndsOn: string | null;
  todayIso: string;
}

export function isCohortCompletedOrExpired(
  cohortStatus: string | null | undefined,
  expectedCompletionDate: string | null | undefined,
  referenceDate: string | null | undefined,
): boolean {
  if (cohortStatus === 'completed' || cohortStatus === 'archived') {
    return true;
  }
  if (expectedCompletionDate && referenceDate) {
    return expectedCompletionDate < referenceDate;
  }
  return false;
}

export function classifyRolloverCandidates(
  students: RolloverStudentInput[],
  stages: RolloverStageRef[],
  period: RolloverPeriodContext,
): RolloverClassification {
  const stageById = new Map<string, RolloverStageRef>();
  const nextStageById = new Map<string, RolloverStageRef>();
  const maxSeqByProgramme = new Map<string, number>();

  for (const stage of stages) {
    stageById.set(stage.id, stage);
    const currentMax = maxSeqByProgramme.get(stage.programmeId) ?? 0;
    if (stage.sequenceNumber > currentMax) {
      maxSeqByProgramme.set(stage.programmeId, stage.sequenceNumber);
    }
  }

  for (const stage of stages) {
    const next = stages.find(
      (candidate) =>
        candidate.programmeId === stage.programmeId &&
        candidate.sequenceNumber === stage.sequenceNumber + 1,
    );
    if (next) {
      nextStageById.set(stage.id, next);
    }
  }

  const cohortCutoff = period.activePeriodStartsOn ?? period.todayIso;
  const resumeCutoff = period.activePeriodEndsOn ?? period.todayIso;

  const finalAttachmentCandidates: RolloverCandidate[] = [];
  const returningAttachmentCandidates: RolloverCandidate[] = [];
  const expiredCohortInClassCandidates: RolloverCandidate[] = [];
  const deferredReviewCandidates: RolloverCandidate[] = [];
  let staleCohortActiveCount = 0;

  for (const s of students) {
    const isActive = s.lifecycleStatus === 'active' || s.lifecycleStatus === 'admitted';
    const currentStage = s.currentStageId ? stageById.get(s.currentStageId) ?? null : null;
    const nextStage = s.currentStageId ? nextStageById.get(s.currentStageId) ?? null : null;
    const maxSeq = maxSeqByProgramme.get(s.programmeId);
    const isTerminalStage = Boolean(
      currentStage && maxSeq !== undefined && currentStage.sequenceNumber >= maxSeq,
    );
    const cohortExpired = isCohortCompletedOrExpired(
      s.cohortStatus,
      s.cohortExpectedCompletionDate,
      cohortCutoff,
    );

    if (isActive && cohortExpired) {
      staleCohortActiveCount += 1;
    }

    if (isActive && s.academicPhase === 'attachment') {
      const expectedAttachmentStages =
        PROGRAMME_ATTACHMENT_STAGE_CODES[s.programmeCode.toUpperCase()];
      const offScheduleAttachment = Boolean(
        expectedAttachmentStages &&
          currentStage &&
          !expectedAttachmentStages.includes(currentStage.code),
      );

      if (isTerminalStage || cohortExpired) {
        const reasons: string[] = [];
        if (isTerminalStage) reasons.push('Final programme stage');
        if (cohortExpired) reasons.push('Cohort ended');
        if (offScheduleAttachment && expectedAttachmentStages) {
          reasons.push(`Standard attach.: ${expectedAttachmentStages.join(', ')}`);
        }
        finalAttachmentCandidates.push({
          studentId: s.id,
          admissionNumber: s.admissionNumber,
          fullName: s.fullName,
          programmeCode: s.programmeCode,
          programmeName: s.programmeName,
          cohortId: s.cohortId,
          cohortCode: s.cohortCode,
          cohortName: s.cohortName,
          cohortStatus: s.cohortStatus,
          cohortExpectedCompletionDate: s.cohortExpectedCompletionDate,
          currentStageCode: currentStage?.code ?? null,
          nextStageCode: null,
          nextStageName: null,
          reasonLabel: reasons.join(' · '),
          referredUnitCount: s.referredUnitCount,
          expectedResumeDate: null,
          offScheduleAttachment,
          // Pre-check clean final-attachment completions; leave referred or off-schedule rows unchecked for review.
          defaultSelected: s.referredUnitCount === 0 && (!offScheduleAttachment || cohortExpired),
        });
      } else {
        const reasonLabel = offScheduleAttachment && expectedAttachmentStages
          ? `Off-schedule (std: ${expectedAttachmentStages.join(', ')})`
          : nextStage
            ? `Advance to ${nextStage.code}`
            : 'Return to In Class';
        returningAttachmentCandidates.push({
          studentId: s.id,
          admissionNumber: s.admissionNumber,
          fullName: s.fullName,
          programmeCode: s.programmeCode,
          programmeName: s.programmeName,
          cohortId: s.cohortId,
          cohortCode: s.cohortCode,
          cohortName: s.cohortName,
          cohortStatus: s.cohortStatus,
          cohortExpectedCompletionDate: s.cohortExpectedCompletionDate,
          currentStageCode: currentStage?.code ?? null,
          nextStageCode: nextStage?.code ?? null,
          nextStageName: nextStage?.name ?? null,
          reasonLabel,
          referredUnitCount: s.referredUnitCount,
          expectedResumeDate: null,
          offScheduleAttachment,
          defaultSelected: s.referredUnitCount === 0 && !offScheduleAttachment,
        });
      }
      continue;
    }

    if (isActive && cohortExpired) {
      expiredCohortInClassCandidates.push({
        studentId: s.id,
        admissionNumber: s.admissionNumber,
        fullName: s.fullName,
        programmeCode: s.programmeCode,
        programmeName: s.programmeName,
        cohortId: s.cohortId,
        cohortCode: s.cohortCode,
        cohortName: s.cohortName,
        cohortStatus: s.cohortStatus,
        cohortExpectedCompletionDate: s.cohortExpectedCompletionDate,
        currentStageCode: currentStage?.code ?? null,
        nextStageCode: null,
        nextStageName: null,
        reasonLabel: s.cohortStatus === 'completed' ? 'Cohort marked completed' : 'Past expected completion',
        referredUnitCount: s.referredUnitCount,
        expectedResumeDate: null,
        offScheduleAttachment: false,
        // Never auto-select in-class students from ended cohorts; HOD must confirm intent.
        defaultSelected: false,
      });
      continue;
    }

    if (s.lifecycleStatus === 'deferred' && s.expectedResumeDate && s.expectedResumeDate <= resumeCutoff) {
      deferredReviewCandidates.push({
        studentId: s.id,
        admissionNumber: s.admissionNumber,
        fullName: s.fullName,
        programmeCode: s.programmeCode,
        programmeName: s.programmeName,
        cohortId: s.cohortId,
        cohortCode: s.cohortCode,
        cohortName: s.cohortName,
        cohortStatus: s.cohortStatus,
        cohortExpectedCompletionDate: s.cohortExpectedCompletionDate,
        currentStageCode: currentStage?.code ?? null,
        nextStageCode: null,
        nextStageName: null,
        reasonLabel: `Expected back ${s.expectedResumeDate}`,
        referredUnitCount: s.referredUnitCount,
        expectedResumeDate: s.expectedResumeDate,
        offScheduleAttachment: false,
        defaultSelected: false,
      });
    }
  }

  const sortCandidates = (list: RolloverCandidate[]) =>
    list.sort(
      (a, b) =>
        a.programmeCode.localeCompare(b.programmeCode) ||
        a.cohortName.localeCompare(b.cohortName) ||
        a.fullName.localeCompare(b.fullName),
    );

  sortCandidates(finalAttachmentCandidates);
  sortCandidates(returningAttachmentCandidates);
  sortCandidates(expiredCohortInClassCandidates);
  sortCandidates(deferredReviewCandidates);

  const totalPendingAttention =
    finalAttachmentCandidates.length +
    returningAttachmentCandidates.length +
    expiredCohortInClassCandidates.length +
    deferredReviewCandidates.length;

  return {
    finalAttachmentCandidates,
    returningAttachmentCandidates,
    expiredCohortInClassCandidates,
    deferredReviewCandidates,
    totalPendingAttention,
    staleCohortActiveCount,
  };
}
