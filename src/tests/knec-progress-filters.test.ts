import { describe, expect, it } from 'vitest';

import {
  filterKnecBookings,
  filterKnecProgressStudents,
  matchesKnecStudentSearch,
} from '@/features/knec/filters';
import type { KnecBookingRecord, StudentKnecSummary } from '@/features/knec/types';

function makeStudent(overrides: Partial<StudentKnecSummary> = {}): StudentKnecSummary {
  return {
    studentId: 'stu-1',
    admissionNumber: 'CND/J-1001/IC/25',
    fullName: 'Alice Wanjiku',
    programmeId: 'prog-1',
    programmeCode: 'CND',
    programmeName: 'Certificate in Nutrition and Dietetics',
    equivalentTrackLabel: 'CHN / CND (1905)',
    departmentName: 'Human Nutrition and Dietetics',
    cohortName: 'CND JAN 25',
    lifecycleStatus: 'active',
    academicPhase: 'in_class',
    knecIndexNumber: '2071330001',
    kcseIndexNumber: '12345678/001',
    nationalIdNumber: '39123456',
    phoneNumber: '0712345678',
    birthCertificateEntryNumber: '0945123456',
    modules: [],
    bookings: [],
    requiredCount: 2,
    completedCount: 1,
    resitCount: 0,
    bookedCount: 1,
    pendingCount: 0,
    completionPercent: 50,
    overallStatus: 'booked',
    ...overrides,
  };
}

function makeBooking(overrides: Partial<KnecBookingRecord> = {}): KnecBookingRecord {
  return {
    id: 'book-1',
    studentId: 'stu-1',
    seriesId: 'ser-nov-2026',
    seriesName: 'November 2026',
    seriesCode: 'NOV-2026',
    seriesYear: 2026,
    seriesMonth: 'November',
    seriesStatus: 'booking_open',
    knecIndexNumber: '2071330001',
    bookingType: 'normal',
    bookingStatus: 'submitted',
    clearanceRef: 'ICMHS/KNEC/NOV-2026/001',
    submittedAt: '2026-10-15T10:00:00Z',
    hodClearedAt: null,
    notes: null,
    papers: [
      {
        id: 'bp-1',
        bookingId: 'book-1',
        moduleId: 'mod-2',
        moduleCode: '1905/2',
        paperId: 'p-201',
        paperCode: '1905/201',
        paperName: 'Communication Skills',
        isResit: false,
        paperStatus: 'booked',
        grade: null,
        remarks: null,
      },
    ],
    ...overrides,
  };
}

describe('KNEC Progress Search & Series Booking Filters', () => {
  it('matches students by admission number, KNEC index, KCSE index, National ID, phone, or name', () => {
    const alice = makeStudent();

    expect(matchesKnecStudentSearch(alice, 'CND/J-1001')).toBe(true);
    expect(matchesKnecStudentSearch(alice, '2071330001')).toBe(true);
    expect(matchesKnecStudentSearch(alice, '12345678/001')).toBe(true);
    expect(matchesKnecStudentSearch(alice, '39123456')).toBe(true);
    expect(matchesKnecStudentSearch(alice, '0712345678')).toBe(true);
    expect(matchesKnecStudentSearch(alice, 'wanjiku')).toBe(true);
    expect(matchesKnecStudentSearch(alice, '99999999')).toBe(false);
  });

  it('filters students who have active (non-cancelled) bookings for a specific KNEC series period', () => {
    const novBooked = makeStudent({
      studentId: 'stu-nov',
      admissionNumber: 'CND/J-1001/IC/25',
      bookings: [makeBooking({ id: 'b-nov', studentId: 'stu-nov', seriesId: 'ser-nov-2026' })],
    });
    const julBooked = makeStudent({
      studentId: 'stu-jul',
      admissionNumber: 'DHN/J-2002/IC/25',
      fullName: 'Brian Otieno',
      programmeCode: 'DHN',
      knecIndexNumber: '40210045012',
      bookings: [
        makeBooking({
          id: 'b-jul',
          studentId: 'stu-jul',
          seriesId: 'ser-jul-2026',
          seriesName: 'July 2026',
          seriesCode: 'JUL-2026',
          seriesMonth: 'July',
        }),
      ],
    });
    const novCancelled = makeStudent({
      studentId: 'stu-cancel',
      admissionNumber: 'CND/J-1003/IC/25',
      fullName: 'Grace Mutua',
      bookings: [
        makeBooking({
          id: 'b-cancel',
          studentId: 'stu-cancel',
          seriesId: 'ser-nov-2026',
          bookingStatus: 'cancelled',
        }),
      ],
    });

    const filteredNov = filterKnecProgressStudents([novBooked, julBooked, novCancelled], {
      seriesFilter: 'ser-nov-2026',
    });
    expect(filteredNov.map((s) => s.studentId)).toEqual(['stu-nov']);

    const filteredJulByIndex = filterKnecProgressStudents([novBooked, julBooked, novCancelled], {
      seriesFilter: 'ser-jul-2026',
      searchQuery: '40210045012',
    });
    expect(filteredJulByIndex.map((s) => s.studentId)).toEqual(['stu-jul']);
  });

  it('excludes superseded certificate records and draft bookings when filtering by a booked KNEC series', () => {
    const marchBooking = makeBooking({
      id: 'b-mar-2027',
      studentId: 'stu-dndt',
      seriesId: 'ser-mar-2027',
      seriesName: 'March 2027',
      seriesCode: 'MAR-2027',
      seriesMonth: 'March',
      seriesYear: 2027,
      papers: [
        {
          id: 'bp-2916',
          bookingId: 'b-mar-2027',
          moduleId: 'mod-2916-2',
          moduleCode: '2916/2',
          paperId: 'p-2916-201',
          paperCode: '2916/201',
          paperName: 'Diet Therapy',
          isResit: false,
          paperStatus: 'booked',
          grade: null,
          remarks: null,
        },
      ],
    });

    const supersededCert = makeStudent({
      studentId: 'stu-cert',
      admissionNumber: 'CHN/MAR-3395/IC/24',
      fullName: 'Claudia Jemosop',
      programmeCode: 'CHN',
      supersededByTransitionStudentId: 'stu-dndt',
      completedCount: 2,
      requiredCount: 2,
      completionPercent: 100,
      overallStatus: 'completed',
      bookings: [marchBooking],
    });

    const activeDndt = makeStudent({
      studentId: 'stu-dndt',
      admissionNumber: 'DNDT/J-7198/IC/26',
      fullName: 'Claudia Jemosop',
      programmeCode: 'DNDT',
      completedCount: 2,
      requiredCount: 4,
      completionPercent: 50,
      overallStatus: 'booked',
      bookings: [marchBooking],
    });

    const draftStudent = makeStudent({
      studentId: 'stu-draft',
      admissionNumber: 'CND/J-1009/IC/25',
      bookings: [
        makeBooking({
          id: 'b-draft',
          studentId: 'stu-draft',
          seriesId: 'ser-mar-2027',
          bookingStatus: 'draft',
        }),
      ],
    });

    const matched = filterKnecProgressStudents([supersededCert, activeDndt, draftStudent], {
      seriesFilter: 'ser-mar-2027',
    });
    expect(matched.map((s) => s.studentId)).toEqual(['stu-dndt']);
  });

  it('filters KNEC bookings by series, status, track, module, and multi-field search', () => {
    const alice = makeStudent();
    const brian = makeStudent({
      studentId: 'stu-2',
      admissionNumber: 'DHN/J-2002/IC/25',
      fullName: 'Brian Otieno',
      programmeCode: 'DHN',
      knecIndexNumber: '40210045012',
    });

    const rows = [
      { ...makeBooking({ id: 'b1', studentId: 'stu-1', seriesId: 'ser-nov-2026', bookingStatus: 'hod_cleared' }), student: alice },
      { ...makeBooking({ id: 'b2', studentId: 'stu-2', seriesId: 'ser-nov-2026', bookingStatus: 'submitted' }), student: brian },
    ];

    expect(
      filterKnecBookings(rows, {
        seriesId: 'ser-nov-2026',
        bookingStatusFilter: 'hod_cleared',
        searchQuery: '12345678/001',
      }).map((r) => r.id),
    ).toEqual(['b1']);

    expect(
      filterKnecBookings(rows, {
        seriesId: 'ser-nov-2026',
        trackFilter: 'DHN_DND',
        moduleFilter: '1905/2',
        searchQuery: 'DHN/J-2002',
      }).map((r) => r.id),
    ).toEqual(['b2']);
  });
});
