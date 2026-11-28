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
  count = 9,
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

function monthsBetweenIntakeAndSlot(
  intakeDateStr: string | null | undefined,
  slot: KnecSeriesSlot,
): number | null {
  if (!intakeDateStr) return null;
  const parsed = new Date(intakeDateStr);
  if (Number.isNaN(parsed.getTime())) return null;
  const startYear = parsed.getUTCFullYear();
  const startMonth = parsed.getUTCMonth() + 1;
  return (slot.seriesYear - startYear) * 12 + (slot.monthIndex - startMonth);
}

const INACTIVE_LIFECYCLE_STATUSES = new Set(['deferred', 'dropped_out', 'suspended', 'withdrawn']);
const TRANSITION_PROGRAMME_CODES = new Set(['DHNT', 'DNDT']);

const MIN_COMPLETED_SEMESTERS_FOR_MOD1 = 4;
const MIN_MONTHS_FOR_SUBSEQUENT_MODULES = 24;

function completedSemestersAtSlot(
  stu: StudentKnecSummary,
  slotIndex: number,
  intakeMonths: number | null,
): number | null {
  const fromPeriod =
    stu.cohortPeriodNumber && stu.cohortPeriodNumber > 0
      ? stu.cohortPeriodNumber + slotIndex
      : null;
  const fromIntake = intakeMonths !== null ? Math.floor(intakeMonths / 4) : null;
  if (fromPeriod !== null && fromIntake !== null) {
    return Math.max(fromPeriod, fromIntake);
  }
  return fromPeriod ?? fromIntake;
}

export function matchesKnecTrackFilter(programmeCode: string, trackFilter: string): boolean {
  if (!trackFilter || trackFilter === 'all') return true;
  const code = programmeCode.trim().toUpperCase();
  if (trackFilter === 'CHN_CND') return code === 'CHN' || code === 'CND';
  if (trackFilter === 'DHN_DND') return code === 'DHN' || code === 'DND';
  if (trackFilter === 'DHNT_DNDT') return code === 'DHNT' || code === 'DNDT';
  return true;
}

export function computeKnecDueCandidates(params: {
  students: StudentKnecSummary[];
  upcomingSlots: KnecSeriesSlot[];
  targetSeriesCode?: string | 'all';
  trackFilter?: string;
  moduleFilter?: string;
  excludeInactive?: boolean;
  excludeAlreadyBooked?: boolean;
}): KnecDueCandidateRow[] {
  const slots = params.upcomingSlots;
  if (slots.length === 0) return [];

  const excludeInactive = params.excludeInactive ?? true;
  const excludeAlreadyBooked = params.excludeAlreadyBooked ?? true;
  const targetCode = (params.targetSeriesCode ?? 'all').trim().toUpperCase();
  const trackFilter = params.trackFilter ?? 'all';
  const moduleFilter = (params.moduleFilter ?? 'all').trim();

  const out: KnecDueCandidateRow[] = [];

  for (const stu of params.students) {
    if (stu.overallStatus === 'completed') continue;
    if (excludeInactive && INACTIVE_LIFECYCLE_STATUSES.has(stu.lifecycleStatus)) continue;
    if (!matchesKnecTrackFilter(stu.programmeCode, trackFilter)) continue;

    // Resit takes priority; otherwise take the earliest pending module in sequence order
    const resitModule = stu.modules.find((m) => m.status === 'resit');
    const pendingModule = stu.modules.find((m) => m.status === 'pending');
    const targetMod = resitModule ?? pendingModule;
    if (!targetMod) continue;

    const progCode = stu.programmeCode.trim().toUpperCase();
    const isTransitionTrack = TRANSITION_PROGRAMME_CODES.has(progCode);
    const hasActiveBookedModule = stu.modules.some((m) => m.status === 'booked');
    const minSlotIndex = hasActiveBookedModule && slots.length > 1 ? 1 : 0;

    let chosenSlot = slots[minSlotIndex];
    let readinessReason = '';

    if (resitModule) {
      chosenSlot = slots[0];
      readinessReason =
        resitModule.resitPaperCodes.length > 0
          ? `Resit (${resitModule.resitPaperCodes.join(', ')})`
          : 'Resit pending';
    } else if (stu.academicPhase === 'graduated' || stu.academicPhase === 'awaiting_graduation') {
      chosenSlot = slots[minSlotIndex];
      readinessReason = hasActiveBookedModule ? 'After current sitting' : 'Awaiting graduation';
    } else if (isTransitionTrack) {
      // DHNT/DNDT transition rules:
      // - Due for Diploma Module 2 (2916/2) immediately after completing Certificate Module 2 (1905/2).
      // - If Certificate prerequisite modules (1905/1 or 1905/2) are still pending/booked, complete those first.
      const certPrereqs = stu.modules.filter((m) => m.module.requirementRole === 'prerequisite_cert');
      const allCertDone = certPrereqs.every(
        (m) => m.status === 'completed' || m.status === 'exempt',
      );
      const hasCertBookedNow = certPrereqs.some((m) => m.status === 'booked');
      const dipMod2 = stu.modules.find(
        (m) => m.module.requirementRole === 'transition_core' && m.module.moduleNumber === 2,
      );

      if (targetMod.module.requirementRole === 'transition_core' && targetMod.module.moduleNumber === 2) {
        if (allCertDone) {
          chosenSlot = slots[minSlotIndex];
          readinessReason = 'Cert M2 completed · Due Dip M2';
        } else if (hasCertBookedNow && slots.length > 1) {
          chosenSlot = slots[1];
          readinessReason = 'After Cert M2 results';
        } else {
          chosenSlot = slots[Math.min(1, slots.length - 1)];
          readinessReason = 'Pending Cert M2';
        }
      } else if (targetMod.module.requirementRole === 'transition_core' && targetMod.module.moduleNumber >= 3) {
        // Transition Diploma Module 3 follows Diploma Module 2 completion (~1 year upgrading horizon)
        const dipMod2BookedNow = dipMod2?.status === 'booked';
        const matchedIdx = slots.findIndex((slot, idx) => {
          if (idx < (dipMod2BookedNow ? Math.max(1, minSlotIndex) : minSlotIndex)) return false;
          const months = monthsBetweenIntakeAndSlot(stu.cohortIntakeDate, slot);
          return months === null || months >= 12;
        });
        chosenSlot = matchedIdx !== -1 ? slots[matchedIdx] : slots[slots.length - 1];
        readinessReason = dipMod2BookedNow
          ? 'After Dip M2 sitting'
          : 'Dip M2 completed · Due Dip M3';
      } else {
        // Prerequisite Cert Module 1 or Cert Module 2 still due first on transition track
        chosenSlot = slots[minSlotIndex];
        readinessReason =
          targetMod.module.moduleNumber === 2
            ? 'Cert M2 prerequisite due'
            : 'Cert M1 prerequisite due';
      }
    } else {
      // Standard track rules:
      // - Module 1 requires at least 4 completed semesters
      // - Subsequent modules (Module 2, and Diploma Module 3) can be booked on the next series once 2 years (24 months) have elapsed
      const modNum = targetMod.module.moduleNumber;
      const matchedIdx = slots.findIndex((slot, idx) => {
        if (idx < minSlotIndex) return false;
        const months = monthsBetweenIntakeAndSlot(stu.cohortIntakeDate, slot);
        if (modNum <= 1) {
          const completedSemesters = completedSemestersAtSlot(stu, idx, months);
          return (
            completedSemesters === null ||
            completedSemesters >= MIN_COMPLETED_SEMESTERS_FOR_MOD1
          );
        }
        return months === null || months >= MIN_MONTHS_FOR_SUBSEQUENT_MODULES;
      });
      chosenSlot = matchedIdx !== -1 ? slots[matchedIdx] : slots[slots.length - 1];
      readinessReason = modNum <= 1 ? '4+ semesters completed' : '2+ years elapsed';
    }

    if (targetCode && targetCode !== 'ALL' && chosenSlot.seriesCode !== targetCode) {
      continue;
    }
    if (moduleFilter && moduleFilter !== 'all' && targetMod.module.moduleCode !== moduleFilter) {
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
