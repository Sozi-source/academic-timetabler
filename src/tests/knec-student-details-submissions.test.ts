import { describe, expect, it } from 'vitest';

import {
  deriveStudentKnecProgress,
  getStudentNextBookableModules,
} from '@/features/knec/domain';
import {
  compareKnecSeriesDesc,
  computeApprovedSubmissionEffects,
  studentKnecDetailSubmissionSchema,
} from '@/features/knec/submissions';
import type { KnecBookingRecord, KnecModuleItem } from '@/features/knec/types';

const certMod1: KnecModuleItem = {
  id: '00000000-0000-4000-8000-000000000101',
  courseFamily: '1905',
  moduleCode: '1905/1',
  moduleNumber: 1,
  title: 'Certificate in Nutrition and Dietetics - Module I',
  sequenceOrder: 1,
  requirementRole: 'core',
  papers: [
    {
      id: 'p-101',
      moduleId: '00000000-0000-4000-8000-000000000101',
      moduleCode: '1905/1',
      paperCode: '1905/101',
      paperNumber: '101',
      paperName: 'ICT, Mathematics and Entrepreneurship',
      paperType: 'theory',
      sortOrder: 1,
    },
    {
      id: 'p-102',
      moduleId: '00000000-0000-4000-8000-000000000101',
      moduleCode: '1905/1',
      paperCode: '1905/102',
      paperNumber: '102',
      paperName: 'Applied Physical Sciences and Anatomy',
      paperType: 'theory',
      sortOrder: 2,
    },
    {
      id: 'p-103',
      moduleId: '00000000-0000-4000-8000-000000000101',
      moduleCode: '1905/1',
      paperCode: '1905/103',
      paperNumber: '103',
      paperName: 'Food Science and Meal Planning Practice',
      paperType: 'practice',
      sortOrder: 3,
    },
  ],
};

const certMod2: KnecModuleItem = {
  id: '00000000-0000-4000-8000-000000000102',
  courseFamily: '1905',
  moduleCode: '1905/2',
  moduleNumber: 2,
  title: 'Certificate in Nutrition and Dietetics - Module II',
  sequenceOrder: 2,
  requirementRole: 'core',
  papers: [
    {
      id: 'p-201',
      moduleId: '00000000-0000-4000-8000-000000000102',
      moduleCode: '1905/2',
      paperCode: '1905/201',
      paperNumber: '201',
      paperName: 'Communication Skills',
      paperType: 'theory',
      sortOrder: 1,
    },
  ],
};

describe('Student KNEC Detail Submissions & Approval Workflow', () => {
  it('validates March/July/November sittings, index number, and referred unit checkboxes', () => {
    const validPassed = studentKnecDetailSubmissionSchema.safeParse({
      moduleId: certMod1.id,
      seriesMonth: 'March',
      seriesYear: 2025,
      knecIndexNumber: '2071330075',
      sittingOutcome: 'passed',
      failedPaperCodes: [],
    });
    expect(validPassed.success).toBe(true);

    const invalidMonth = studentKnecDetailSubmissionSchema.safeParse({
      moduleId: certMod1.id,
      seriesMonth: 'January',
      seriesYear: 2025,
      knecIndexNumber: '2071330075',
      sittingOutcome: 'passed',
      failedPaperCodes: [],
    });
    expect(invalidMonth.success).toBe(false);

    const missingFailedPapers = studentKnecDetailSubmissionSchema.safeParse({
      moduleId: certMod1.id,
      seriesMonth: 'July',
      seriesYear: 2026,
      knecIndexNumber: '2071330075',
      sittingOutcome: 'referred',
      failedPaperCodes: [],
    });
    expect(missingFailedPapers.success).toBe(false);

    const validReferred = studentKnecDetailSubmissionSchema.safeParse({
      moduleId: certMod1.id,
      seriesMonth: 'November',
      seriesYear: 2025,
      knecIndexNumber: '2071330075',
      sittingOutcome: 'referred',
      failedPaperCodes: ['1905/102'],
      studentNotes: 'Sat at main campus',
    });
    expect(validReferred.success).toBe(true);
  });

  it('computes module status and paper-level results upon HOD approval', () => {
    const referredEffects = computeApprovedSubmissionEffects({
      modulePapers: certMod1.papers,
      sittingOutcome: 'referred',
      failedPaperCodes: ['1905/102', '9999/999'],
    });
    expect(referredEffects.moduleStatus).toBe('resit');
    expect(referredEffects.resitPaperCodes).toEqual(['1905/102']);
    expect(referredEffects.targetSeriesStatus).toBe('results_released');
    expect(referredEffects.bookingStatus).toBe('results_recorded');
    expect(referredEffects.paperUpdates.map((p) => [p.paperCode, p.paperStatus])).toEqual([
      ['1905/101', 'passed'],
      ['1905/102', 'referred'],
      ['1905/103', 'passed'],
    ]);

    const passedEffects = computeApprovedSubmissionEffects({
      modulePapers: certMod1.papers,
      sittingOutcome: 'passed',
      failedPaperCodes: ['1905/102'],
    });
    expect(passedEffects.moduleStatus).toBe('completed');
    expect(passedEffects.resitPaperCodes).toEqual([]);
    expect(passedEffects.paperUpdates.every((p) => p.paperStatus === 'passed')).toBe(true);

    const awaitingEffects = computeApprovedSubmissionEffects({
      modulePapers: certMod1.papers,
      sittingOutcome: 'awaiting_results',
      failedPaperCodes: [],
    });
    expect(awaitingEffects.moduleStatus).toBe('booked');
    expect(awaitingEffects.targetSeriesStatus).toBe('in_progress');
    expect(awaitingEffects.bookingStatus).toBe('sat');
    expect(awaitingEffects.paperUpdates.every((p) => p.paperStatus === 'sat')).toBe(true);
  });

  it('orders KNEC series chronologically and blocks next module until approved referred papers are booked and passed', () => {
    const march2026Effects = computeApprovedSubmissionEffects({
      modulePapers: certMod1.papers,
      sittingOutcome: 'referred',
      failedPaperCodes: ['1905/102'],
    });

    const march2026Booking: KnecBookingRecord = {
      id: 'book-mar-2026',
      studentId: 'stu-1',
      seriesId: 'ser-mar-2026',
      seriesName: 'March 2026',
      seriesCode: 'MAR-2026',
      seriesYear: 2026,
      seriesMonth: 'March',
      seriesStatus: 'results_released',
      knecIndexNumber: '2071330075',
      bookingType: 'historical',
      bookingStatus: 'results_recorded',
      clearanceRef: 'ICMHS/KNEC/MAR-2026/001',
      submittedAt: null,
      hodClearedAt: null,
      notes: null,
      papers: march2026Effects.paperUpdates.map((p, idx) => ({
        id: `bp-mar-${idx}`,
        bookingId: 'book-mar-2026',
        moduleId: certMod1.id,
        moduleCode: certMod1.moduleCode,
        paperId: p.paperId,
        paperCode: p.paperCode,
        paperName: p.paperName,
        isResit: false,
        paperStatus: p.paperStatus,
        grade: null,
        remarks: null,
      })),
    };

    const progressAfterApproval = deriveStudentKnecProgress({
      modules: [certMod1, certMod2],
      storedStatuses: [
        {
          moduleId: certMod1.id,
          status: march2026Effects.moduleStatus,
          completionSource: 'student_verified',
          completedSeriesName: null,
          resitPaperCodes: march2026Effects.resitPaperCodes,
          notes: null,
        },
      ],
      bookings: [march2026Booking],
    });

    expect(progressAfterApproval.items[0]?.status).toBe('resit');
    expect(progressAfterApproval.items[0]?.resitPaperCodes).toEqual(['1905/102']);
    expect(getStudentNextBookableModules(progressAfterApproval.items).map((m) => m.module.moduleCode)).toEqual([
      '1905/1',
    ]);

    // Later November 2026 resit sitting passes 1905/102; chronological sort places Nov 2026 ahead of Jul/Mar 2026
    const nov2026ResitBooking: KnecBookingRecord = {
      id: 'book-nov-2026',
      studentId: 'stu-1',
      seriesId: 'ser-nov-2026',
      seriesName: 'November 2026',
      seriesCode: 'NOV-2026',
      seriesYear: 2026,
      seriesMonth: 'November',
      seriesStatus: 'results_released',
      knecIndexNumber: '2071330075',
      bookingType: 'resit',
      bookingStatus: 'results_recorded',
      clearanceRef: 'ICMHS/KNEC/NOV-2026/001',
      submittedAt: null,
      hodClearedAt: null,
      notes: null,
      papers: [
        {
          id: 'bp-nov-102',
          bookingId: 'book-nov-2026',
          moduleId: certMod1.id,
          moduleCode: certMod1.moduleCode,
          paperId: 'p-102',
          paperCode: '1905/102',
          paperName: 'Applied Physical Sciences and Anatomy',
          isResit: true,
          paperStatus: 'passed',
          grade: 'PASS',
          remarks: null,
        },
      ],
    };

    const july2026Dummy = {
      ...march2026Booking,
      id: 'book-jul-2026',
      seriesName: 'July 2026',
      seriesCode: 'JUL-2026',
      seriesMonth: 'July',
    };

    const sortedChronologically = [march2026Booking, july2026Dummy, nov2026ResitBooking].sort(
      compareKnecSeriesDesc,
    );
    expect(sortedChronologically.map((b) => b.seriesCode)).toEqual([
      'NOV-2026',
      'JUL-2026',
      'MAR-2026',
    ]);

    const progressAfterResitPass = deriveStudentKnecProgress({
      modules: [certMod1, certMod2],
      storedStatuses: [
        {
          moduleId: certMod1.id,
          status: 'resit',
          completionSource: 'student_verified',
          completedSeriesName: null,
          resitPaperCodes: ['1905/102'],
          notes: null,
        },
      ],
      bookings: [nov2026ResitBooking, march2026Booking],
    });

    expect(progressAfterResitPass.items[0]?.status).toBe('completed');
    expect(getStudentNextBookableModules(progressAfterResitPass.items).map((m) => m.module.moduleCode)).toEqual([
      '1905/2',
    ]);
  });
});
