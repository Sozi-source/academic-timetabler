import { z } from 'zod';

import type {
  KnecExamSeriesStatus,
  KnecModuleStatus,
  KnecPaperItem,
  KnecPaperResultStatus,
  KnecSittingOutcome,
} from './types';

export const KNEC_SITTING_MONTHS = ['March', 'July', 'November'] as const;
export type KnecSittingMonth = (typeof KNEC_SITTING_MONTHS)[number];

const MONTH_CHRONOLOGY_ORDER: Record<string, number> = {
  march: 3,
  mar: 3,
  july: 7,
  jul: 7,
  november: 11,
  nov: 11,
};

/**
 * Returns a sortable month number (March=3, July=7, November=11) for chronological KNEC series ordering.
 */
export function getKnecSeriesMonthOrder(month: string | null | undefined): number {
  const key = (month ?? '').trim().toLowerCase();
  return MONTH_CHRONOLOGY_ORDER[key] ?? MONTH_CHRONOLOGY_ORDER[key.slice(0, 3)] ?? 0;
}

/**
 * Comparator sorting KNEC bookings from newest series sitting to oldest
 * (e.g. November 2026 before July 2026 before March 2026).
 */
export function compareKnecSeriesDesc(
  a: { seriesYear: number; seriesMonth: string; seriesName: string },
  b: { seriesYear: number; seriesMonth: string; seriesName: string },
): number {
  if (b.seriesYear !== a.seriesYear) {
    return b.seriesYear - a.seriesYear;
  }
  const monthDiff = getKnecSeriesMonthOrder(b.seriesMonth) - getKnecSeriesMonthOrder(a.seriesMonth);
  if (monthDiff !== 0) return monthDiff;
  return a.seriesName.localeCompare(b.seriesName);
}

export const studentKnecDetailSubmissionSchema = z
  .object({
    moduleId: z.string().uuid('Select a valid KNEC module.'),
    seriesMonth: z.enum(KNEC_SITTING_MONTHS, {
      message: 'Select the exam sitting month (March, July, or November).',
    }),
    seriesYear: z.coerce
      .number()
      .int()
      .min(2015, 'Select a valid exam year (2015 or later).')
      .max(2100, 'Select a valid exam year.'),
    knecIndexNumber: z
      .string()
      .trim()
      .min(3, 'Enter your KNEC index number for that exam sitting.')
      .max(40, 'KNEC index number must be at most 40 characters.'),
    sittingOutcome: z.enum(['passed', 'referred', 'awaiting_results']),
    failedPaperCodes: z.array(z.string().trim().min(1)).default([]),
    studentNotes: z
      .string()
      .trim()
      .max(400, 'Notes must be 400 characters or fewer.')
      .optional()
      .transform((v) => (v && v.length > 0 ? v : null)),
  })
  .superRefine((data, ctx) => {
    if (data.sittingOutcome === 'referred' && data.failedPaperCodes.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['failedPaperCodes'],
        message: 'Check at least one referred/failed unit for this module.',
      });
    }
  });

export interface ApprovedSubmissionEffects {
  moduleStatus: KnecModuleStatus;
  resitPaperCodes: string[];
  targetSeriesStatus: KnecExamSeriesStatus;
  bookingStatus: 'results_recorded' | 'sat';
  paperUpdates: Array<{
    paperId: string;
    paperCode: string;
    paperName: string;
    paperStatus: KnecPaperResultStatus;
    isResit: boolean;
  }>;
}

/**
 * Computes the authoritative KNEC module status, resit paper list, and paper-level
 * sitting records produced when an HOD verifies and approves a student's submission.
 */
export function computeApprovedSubmissionEffects(params: {
  modulePapers: KnecPaperItem[];
  sittingOutcome: KnecSittingOutcome;
  failedPaperCodes: string[];
}): ApprovedSubmissionEffects {
  const validPaperCodes = new Set(params.modulePapers.map((p) => p.paperCode));
  const normalizedFailed =
    params.sittingOutcome === 'referred'
      ? Array.from(
          new Set(params.failedPaperCodes.map((c) => c.trim()).filter((c) => validPaperCodes.has(c))),
        )
      : [];

  const failedSet = new Set(normalizedFailed);

  // If all papers in the module were somehow checked or outcome is 'referred' with checked papers,
  // module status must stay 'resit' so the student books those papers before advancing.
  const moduleStatus: KnecModuleStatus =
    params.sittingOutcome === 'passed'
      ? 'completed'
      : params.sittingOutcome === 'referred'
        ? 'resit'
        : 'booked';

  const targetSeriesStatus: KnecExamSeriesStatus =
    params.sittingOutcome === 'awaiting_results' ? 'in_progress' : 'results_released';

  const bookingStatus: 'results_recorded' | 'sat' =
    params.sittingOutcome === 'awaiting_results' ? 'sat' : 'results_recorded';

  const paperUpdates = params.modulePapers.map((paper) => {
    let paperStatus: KnecPaperResultStatus = 'passed';
    if (params.sittingOutcome === 'awaiting_results') {
      paperStatus = 'sat';
    } else if (params.sittingOutcome === 'referred' && failedSet.has(paper.paperCode)) {
      paperStatus = 'referred';
    }
    return {
      paperId: paper.id,
      paperCode: paper.paperCode,
      paperName: paper.paperName,
      paperStatus,
      isResit: false,
    };
  });

  return {
    moduleStatus,
    resitPaperCodes: normalizedFailed,
    targetSeriesStatus,
    bookingStatus,
    paperUpdates,
  };
}
