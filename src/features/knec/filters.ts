import type { KnecBookingRecord, StudentKnecSummary } from './types';

export interface KnecProgressFilterInput {
  searchQuery?: string;
  trackFilter?: string;
  deptStatusFilter?: string;
  knecStatusFilter?: string;
  seriesFilter?: string;
  moduleFilter?: string;
}

export interface KnecBookingFilterInput {
  seriesId?: string;
  trackFilter?: string;
  moduleFilter?: string;
  bookingStatusFilter?: string;
  bookingTypeFilter?: string;
  searchQuery?: string;
}

function matchesTrackFilter(programmeCode: string, trackFilter: string): boolean {
  if (!trackFilter || trackFilter === 'all') return true;
  if (trackFilter === 'CHN_CND') return ['CHN', 'CND'].includes(programmeCode);
  if (trackFilter === 'DHN_DND') return ['DHN', 'DND'].includes(programmeCode);
  if (trackFilter === 'DHNT_DNDT') return ['DHNT', 'DNDT'].includes(programmeCode);
  return true;
}

/**
 * Matches a student KNEC record across name, admission number, KNEC/KCSE index
 * numbers, National ID, phone number, birth cert entry number, and cohort.
 */
export function matchesKnecStudentSearch(
  student: StudentKnecSummary,
  rawQuery: string | undefined,
): boolean {
  const q = (rawQuery ?? '').trim().toLowerCase();
  if (!q) return true;

  if (student.fullName.toLowerCase().includes(q)) return true;
  if (student.admissionNumber.toLowerCase().includes(q)) return true;
  if ((student.knecIndexNumber ?? '').toLowerCase().includes(q)) return true;
  if ((student.kcseIndexNumber ?? '').toLowerCase().includes(q)) return true;
  if ((student.nationalIdNumber ?? '').toLowerCase().includes(q)) return true;
  if ((student.phoneNumber ?? '').toLowerCase().includes(q)) return true;
  if ((student.birthCertificateEntryNumber ?? '').toLowerCase().includes(q)) return true;
  if ((student.cohortName ?? '').toLowerCase().includes(q)) return true;

  return student.bookings.some(
    (b) =>
      (b.knecIndexNumber ?? '').toLowerCase().includes(q) ||
      (b.clearanceRef ?? '').toLowerCase().includes(q),
  );
}

/**
 * Returns true when a student record itself (or a non-superseded record's own
 * module) has a submitted/active/recorded booking in the given KNEC series.
 */
export function studentHasSeriesBooking(
  student: StudentKnecSummary,
  seriesId: string,
): boolean {
  const ownModuleCodes = new Set(student.modules.map((m) => m.module.moduleCode));
  return student.bookings.some((b) => {
    if (b.seriesId !== seriesId) return false;
    if (b.bookingStatus === 'cancelled' || b.bookingStatus === 'draft') return false;
    if (b.studentId !== student.studentId) {
      if (student.supersededByTransitionStudentId) return false;
      const matchesOwnModule = b.papers.some(
        (p) => p.paperStatus !== 'cancelled' && ownModuleCodes.has(p.moduleCode),
      );
      if (!matchesOwnModule) return false;
    }
    return true;
  });
}

/**
 * Filters student KNEC progress summaries using the active search, series,
 * module, programme track, department status, and KNEC status filters.
 */
export function filterKnecProgressStudents(
  students: StudentKnecSummary[],
  filters: KnecProgressFilterInput,
): StudentKnecSummary[] {
  const trackFilter = filters.trackFilter ?? 'all';
  const deptStatusFilter = filters.deptStatusFilter ?? 'all';
  const knecStatusFilter = filters.knecStatusFilter ?? 'all';
  const seriesFilter = filters.seriesFilter ?? 'all';
  const moduleFilter = filters.moduleFilter ?? 'all';

  return students.filter((s) => {
    if (!matchesKnecStudentSearch(s, filters.searchQuery)) {
      return false;
    }

    if (!matchesTrackFilter(s.programmeCode, trackFilter)) {
      return false;
    }

    if (deptStatusFilter !== 'all') {
      if (
        deptStatusFilter === 'in_class' &&
        !(s.lifecycleStatus === 'active' && s.academicPhase === 'in_class')
      ) {
        return false;
      }
      if (deptStatusFilter === 'attachment' && s.academicPhase !== 'attachment') {
        return false;
      }
      if (deptStatusFilter === 'awaiting_graduation' && s.academicPhase !== 'awaiting_graduation') {
        return false;
      }
      if (deptStatusFilter === 'graduated' && s.lifecycleStatus !== 'graduated') {
        return false;
      }
    }

    if (knecStatusFilter !== 'all' && s.overallStatus !== knecStatusFilter) {
      return false;
    }

    if (seriesFilter !== 'all' && !studentHasSeriesBooking(s, seriesFilter)) {
      return false;
    }

    if (moduleFilter !== 'all') {
      const hasBookingForModule = s.bookings.some(
        (b) =>
          b.bookingStatus !== 'cancelled' &&
          b.bookingStatus !== 'draft' &&
          (b.studentId === s.studentId || !s.supersededByTransitionStudentId) &&
          (seriesFilter === 'all' || b.seriesId === seriesFilter) &&
          b.papers.some((p) => p.paperStatus !== 'cancelled' && p.moduleCode === moduleFilter),
      );
      const modItem = s.modules.find((m) => m.module.moduleCode === moduleFilter);
      if (!modItem) return false;
      if (knecStatusFilter === 'booked') {
        if (modItem.status !== 'booked' && !hasBookingForModule) return false;
      } else if (seriesFilter !== 'all') {
        if (!hasBookingForModule) return false;
      } else if (knecStatusFilter === 'completed') {
        if (modItem.status !== 'completed' && modItem.status !== 'exempt') return false;
      } else if (knecStatusFilter === 'resit_pending') {
        if (modItem.status !== 'resit') return false;
      } else if (modItem.status === 'pending' && !hasBookingForModule) {
        return false;
      }
    }

    return true;
  });
}

/**
 * Filters KNEC series booking records by series, track, module, status, type,
 * and candidate search query (name, admission no., KNEC/KCSE index, ID, ref).
 */
export function filterKnecBookings<T extends KnecBookingRecord & { student: StudentKnecSummary }>(
  bookings: T[],
  filters: KnecBookingFilterInput,
): T[] {
  const seriesId = filters.seriesId ?? 'all';
  const trackFilter = filters.trackFilter ?? 'all';
  const moduleFilter = filters.moduleFilter ?? 'all';
  const bookingStatusFilter = filters.bookingStatusFilter ?? 'all';
  const bookingTypeFilter = filters.bookingTypeFilter ?? 'all';
  const q = (filters.searchQuery ?? '').trim().toLowerCase();

  return bookings.filter((b) => {
    if (seriesId !== 'all' && b.seriesId !== seriesId) return false;
    if (!matchesTrackFilter(b.student.programmeCode, trackFilter)) return false;

    if (moduleFilter !== 'all') {
      const hasMod = b.papers.some(
        (p) => p.paperStatus !== 'cancelled' && p.moduleCode === moduleFilter,
      );
      if (!hasMod) return false;
    }

    if (bookingStatusFilter !== 'all' && b.bookingStatus !== bookingStatusFilter) return false;
    if (bookingTypeFilter !== 'all' && b.bookingType !== bookingTypeFilter) return false;

    if (q) {
      const hit =
        matchesKnecStudentSearch(b.student, q) ||
        (b.knecIndexNumber ?? '').toLowerCase().includes(q) ||
        (b.clearanceRef ?? '').toLowerCase().includes(q);
      if (!hit) return false;
    }

    return true;
  });
}
