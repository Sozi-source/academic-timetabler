import { normalizeKnecSeriesCode } from './domain';
import { calculateKnecBookingFee } from './fee-calculator';
import type { KnecExamSeriesItem, StudentKnecSummary } from './types';

export const KNEC_ANNUAL_SERIES_MONTHS = ['March', 'July', 'November'] as const;
export type KnecSeriesMonthName = (typeof KNEC_ANNUAL_SERIES_MONTHS)[number];

export interface KnecSeriesSlot {
  seriesMonth: KnecSeriesMonthName;
  seriesYear: number;
  seriesName: string;
  seriesCode: string;
  monthIndex: number; // 3, 7, or 11
}

export interface KnecDueCandidateRow {
  studentId: string;
  studentName: string;
  admissionNumber: string;
  programmeCode: string;
  cohortName: string | null;
  moduleId: string;
  moduleCode: string;
  moduleTitle: string;
  dueType: 'resit' | 'normal';
  resitPaperCodes: string[];
  seriesName: string;
  seriesCode: string;
  seriesYear: number;
  seriesMonth: KnecSeriesMonthName;
  alreadyBookedInSeries: boolean;
  knecIndexNumber: string | null;
  missingBiodataCount: number;
  advisedFeeKes: number;
  readinessReason: string;
}

const MONTH_INDEX_MAP: Record<KnecSeriesMonthName, number> = {
  March: 3,
  July: 7,
  November: 11,
};

function makeSlot(seriesMonth: KnecSeriesMonthName, seriesYear: number): KnecSeriesSlot {
  return {
    seriesMonth,
    seriesYear,
    seriesName: `${seriesMonth} ${seriesYear}`,
    seriesCode: normalizeKnecSeriesCode(seriesMonth, seriesYear),
    monthIndex: MONTH_INDEX_MAP[seriesMonth],
  };
}

/**
 * Generates chronological KNEC exam series slots (March, July, November)
 * starting from the next active/upcoming sitting after `referenceDate`.
 */
export function getUpcomingKnecSeriesSlots(
  referenceDate: Date = new Date(),
  count = 6,
  existingSeries: KnecExamSeriesItem[] = [],
): KnecSeriesSlot[] {
  const refYear = referenceDate.getUTCFullYear();
  const refMonth = referenceDate.getUTCMonth() + 1;

  let cursorYear = refYear;
  let monthPos: number;
  if (refMonth <= 2) {
    monthPos = 0; // March
  } else if (refMonth <= 6) {
    monthPos = 1; // July
  } else if (refMonth <= 10) {
    monthPos = 2; // November
  } else {
    monthPos = 0; // March next year
    cursorYear += 1;
  }

  // If an existing booking_open series precedes cursor (e.g. an open March window inspected in March), anchor from it
  const openSeries = existingSeries
    .filter((s) => s.status === 'booking_open')
    .sort((a, b) => a.seriesYear - b.seriesYear);
  if (openSeries.length > 0) {
    const earliest = openSeries[0];
    const idx = KNEC_ANNUAL_SERIES_MONTHS.indexOf(
      earliest.seriesMonth as KnecSeriesMonthName,
    );
    if (
      idx !== -1 &&
      (earliest.seriesYear < cursorYear ||
        (earliest.seriesYear === cursorYear && idx < monthPos))
    ) {
      cursorYear = earliest.seriesYear;
      monthPos = idx;
    }
  }

  const slots: KnecSeriesSlot[] = [];
  for (let i = 0; i < count; i += 1) {
    const m = KNEC_ANNUAL_SERIES_MONTHS[monthPos];
    slots.push(makeSlot(m, cursorYear));
    monthPos += 1;
    if (monthPos >= KNEC_ANNUAL_SERIES_MONTHS.length) {
      monthPos = 0;
      cursorYear += 1;
    }
  }
  return slots;
}

function monthsBetweenIntakeAndSlot(intakeDateStr: string | null | undefined, slot: KnecSeriesSlot): number | null {
  if (!intakeDateStr) return null;
  const parsed = new Date(intakeDateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const startYear = parsed.getUTCFullYear();
  const startMonth = parsed.getUTCMonth() + 1;
  return (slot.seriesYear - startYear) * 12 + (slot.monthIndex - startMonth);
}

const INACTIVE_LIFECYCLE_STATUSES = new Set(['deferred', 'dropped_out', 'suspended', 'withdrawn']);

export function computeKnecDueCandidates(params: {
  students: StudentKnecSummary[];
  upcomingSlots: KnecSeriesSlot[];
  targetSeriesCode?: string | 'all';
  excludeInactive?: boolean;
  excludeAlreadyBooked?: boolean;
}): KnecDueCandidateRow[] {
  const slots = params.upcomingSlots;
  if (slots.length === 0) return [];

  const excludeInactive = params.excludeInactive ?? true;
  const excludeAlreadyBooked = params.excludeAlreadyBooked ?? true;
  const targetCode = (params.targetSeriesCode ?? 'all').trim().toUpperCase();

  const out: KnecDueCandidateRow[] = [];

  for (const stu of params.students) {
    if (stu.overallStatus === 'completed') continue;
    if (excludeInactive && INACTIVE_LIFECYCLE_STATUSES.has(stu.lifecycleStatus)) continue;

    // 1. Determine next due module: resits take priority, otherwise earliest pending module
    const resitModule = stu.modules.find((m) => m.status === 'resit');
    const pendingModule = stu.modules.find((m) => m.status === 'pending');
    const targetMod = resitModule ?? pendingModule;
    if (!targetMod) continue;

    const hasActiveBookedModule = stu.modules.some((m) => m.status === 'booked');

    // 2. Determine recommended upcoming KNEC series slot (March / July / November)
    let chosenSlot = slots[0];
    let readinessReason = '';

    if (resitModule) {
      chosenSlot = slots[0];
      readinessReason =
        resitModule.resitPaperCodes.length > 0
          ? `Resit (${resitModule.resitPaperCodes.join(', ')})`
          : 'Resit pending';
    } else if (hasActiveBookedModule && slots.length > 1) {
      chosenSlot = slots[1];
      readinessReason = 'Next module after current sitting';
    } else if (
      stu.academicPhase === 'graduated' ||
      stu.academicPhase === 'awaiting_graduation' ||
      stu.academicPhase === 'attachment'
    ) {
      chosenSlot = slots[0];
      readinessReason =
        stu.academicPhase === 'attachment' ? 'On attachment' : 'Awaiting graduation';
    } else if (stu.completedCount > 0) {
      chosenSlot = slots[0];
      readinessReason = 'Ready for next module';
    } else {
      // Module I readiness aligned to annual 3-term intake progression:
      // Jan intake -> March next year (~14 mo); May intake -> July (~14 mo); Sep intake -> Nov (~14 mo)
      const matchedIdx = slots.findIndex((slot) => {
        const months = monthsBetweenIntakeAndSlot(stu.cohortIntakeDate, slot);
        return months === null || months >= 12;
      });
      chosenSlot = matchedIdx !== -1 ? slots[matchedIdx] : slots[slots.length - 1];
      readinessReason = stu.cohortName ? `Cohort ${stu.cohortName}` : 'Pending Module I';
    }

    if (targetCode && targetCode !== 'ALL' && chosenSlot.seriesCode !== targetCode) {
      continue;
    }

    const alreadyBookedInSeries = stu.bookings.some(
      (b) =>
        b.bookingStatus !== 'cancelled' &&
        (b.seriesCode.toUpperCase() === chosenSlot.seriesCode ||
          b.seriesName.toLowerCase() === chosenSlot.seriesName.toLowerCase()),
    );
    if (excludeAlreadyBooked && alreadyBookedInSeries) continue;

    const papersForFee =
      targetMod.status === 'resit' && targetMod.resitPaperCodes.length > 0
        ? targetMod.module.papers
            .filter((p) => targetMod.resitPaperCodes.includes(p.paperCode))
            .map((p) => ({
              moduleCode: targetMod.module.moduleCode,
              paperCode: p.paperCode,
              paperName: p.paperName,
              paperType: p.paperType,
              isResit: true,
            }))
        : targetMod.module.papers.map((p) => ({
            moduleCode: targetMod.module.moduleCode,
            paperCode: p.paperCode,
            paperName: p.paperName,
            paperType: p.paperType,
            isResit: targetMod.status === 'resit',
          }));

    const fee = calculateKnecBookingFee({
      programmeCode: stu.programmeCode,
      papers: papersForFee,
    });

    out.push({
      studentId: stu.studentId,
      studentName: stu.fullName,
      admissionNumber: stu.admissionNumber,
      programmeCode: stu.programmeCode,
      cohortName: stu.cohortName,
      moduleId: targetMod.module.id,
      moduleCode: targetMod.module.moduleCode,
      moduleTitle: targetMod.module.title,
      dueType: targetMod.status === 'resit' ? 'resit' : 'normal',
      resitPaperCodes: [...targetMod.resitPaperCodes],
      seriesName: chosenSlot.seriesName,
      seriesCode: chosenSlot.seriesCode,
      seriesYear: chosenSlot.seriesYear,
      seriesMonth: chosenSlot.seriesMonth,
      alreadyBookedInSeries,
      knecIndexNumber: stu.knecIndexNumber,
      missingBiodataCount: stu.missingProfileFields?.length ?? 0,
      advisedFeeKes: fee.totalFee,
      readinessReason,
    });
  }

  return out.sort(
    (a, b) =>
      a.seriesYear - b.seriesYear ||
      MONTH_INDEX_MAP[a.seriesMonth] - MONTH_INDEX_MAP[b.seriesMonth] ||
      a.moduleCode.localeCompare(b.moduleCode) ||
      a.studentName.localeCompare(b.studentName),
  );
}
