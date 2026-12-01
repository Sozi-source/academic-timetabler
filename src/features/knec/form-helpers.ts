import { calculateKnecBookingFee, type KnecFeeBreakdown } from './fee-calculator';
import type { KnecBookingFormContext, KnecPaperResultStatus } from './types';

export type KnecSeriesWindow = 'mar_apr' | 'jul_aug' | 'nov_dec';

export interface KnecFormPaperRow {
  moduleCode: string;
  paperCode: string;
  paperName: string;
  isResit: boolean;
  paperStatus: KnecPaperResultStatus;
}

export interface KnecFormViewModel {
  isBlank: boolean;
  allPapers: KnecFormPaperRow[];
  fee: KnecFeeBreakdown | null;
  seriesWindow: KnecSeriesWindow | null;
  seriesYear: string | null;
  selectedModules: Array<1 | 2 | 3>;
  moduleCodesLabel: string;
  sittingType: 'normal' | 'resit' | 'mixed' | null;
  applicationDateLabel: string | null;
  clearanceRef: string | null;
  seriesName: string | null;
}

export const KNEC_FILING_NOTICE =
  "This form MUST be completed by candidates applying for KNEC Examination at least 2 months prior to the Examination Series and an approved copy FILED at the Registrar's Office.";

function inferSeriesWindow(seriesMonth?: string | null, seriesName?: string | null): KnecSeriesWindow | null {
  const token = `${seriesMonth ?? ''} ${seriesName ?? ''}`.toLowerCase();
  if (token.includes('mar') || token.includes('apr')) return 'mar_apr';
  if (token.includes('jul') || token.includes('aug')) return 'jul_aug';
  if (token.includes('nov') || token.includes('dec')) return 'nov_dec';
  return null;
}

function parseModuleNumberFromCode(moduleCode: string): 1 | 2 | 3 | null {
  const match = moduleCode.match(/\/([123])\b/);
  if (!match) return null;
  const num = Number(match[1]);
  if (num === 1 || num === 2 || num === 3) return num;
  return null;
}

function formatApplicationDate(isoDate?: string | null): string | null {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-KE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

/**
 * Normalizes booking context (or blank template mode when context is omitted)
 * into a shared view-model for both HTML print preview and React-PDF output.
 */
export function deriveKnecFormViewModel(
  context?: KnecBookingFormContext | null,
): KnecFormViewModel {
  if (!context) {
    return {
      isBlank: true,
      allPapers: [],
      fee: null,
      seriesWindow: null,
      seriesYear: null,
      selectedModules: [],
      moduleCodesLabel: '',
      sittingType: null,
      applicationDateLabel: null,
      clearanceRef: null,
      seriesName: null,
    };
  }

  const allPapers: KnecFormPaperRow[] = context.modulesSummary.flatMap((mod) =>
    mod.papers.map((paper) => ({
      moduleCode: mod.moduleCode,
      paperCode: paper.paperCode,
      paperName: paper.paperName,
      isResit: paper.isResit,
      paperStatus: paper.paperStatus,
    })),
  );

  const fee = calculateKnecBookingFee({
    programmeCode: context.student.programmeCode,
    papers: allPapers,
  });

  const selectedModuleSet = new Set<1 | 2 | 3>();
  for (const mod of context.modulesSummary) {
    const parsedNum = parseModuleNumberFromCode(mod.moduleCode);
    if (parsedNum) selectedModuleSet.add(parsedNum);
  }

  const sittingType =
    context.booking.bookingType === 'resit'
      ? 'resit'
      : context.booking.bookingType === 'mixed'
        ? 'mixed'
        : 'normal';

  const yearFromBooking = context.booking.seriesYear
    ? String(context.booking.seriesYear)
    : context.booking.seriesName.match(/\b(20\d{2})\b/)?.[1] ?? null;

  return {
    isBlank: false,
    allPapers,
    fee,
    seriesWindow: inferSeriesWindow(context.booking.seriesMonth, context.booking.seriesName),
    seriesYear: yearFromBooking,
    selectedModules: Array.from(selectedModuleSet).sort((a, b) => a - b),
    moduleCodesLabel: context.modulesSummary.map((m) => m.moduleCode).join(', '),
    sittingType,
    applicationDateLabel: formatApplicationDate(context.booking.submittedAt),
    clearanceRef: context.booking.clearanceRef ?? null,
    seriesName: context.booking.seriesName,
  };
}
