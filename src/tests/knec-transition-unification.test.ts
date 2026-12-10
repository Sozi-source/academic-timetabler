import { describe, expect, it } from 'vitest';

import {
  canonicalKnecTrackLabel,
  deriveStudentKnecProgress,
  getStudentNextBookableModules,
} from '@/features/knec/domain';
import {
  computeKnecDueCandidates,
  getUpcomingKnecSeriesSlots,
} from '@/features/knec/due-forecast';
import type { KnecBookingRecord, KnecModuleItem } from '@/features/knec/types';
import {
  buildUnifiedTransitionGroups,
  mergeUnifiedBiodataFields,
  mergeUnifiedBookings,
  mergeUnifiedKnecIndexNumber,
  mergeUnifiedStoredStatuses,
} from '@/features/knec/unification';

const certMod1: KnecModuleItem = {
  id: 'm-1905-1',
  courseFamily: '1905',
  moduleCode: '1905/1',
  moduleNumber: 1,
  title: 'Certificate in Nutrition and Dietetics - Module I',
  sequenceOrder: 1,
  requirementRole: 'prerequisite_cert',
  papers: [
    {
      id: 'p-101',
      moduleId: 'm-1905-1',
      moduleCode: '1905/1',
      paperCode: '1905/101',
      paperNumber: '101',
      paperName: 'ICT, Mathematics and Entrepreneurship',
      paperType: 'theory',
      sortOrder: 1,
    },
  ],
};

const certMod2: KnecModuleItem = {
  id: 'm-1905-2',
  courseFamily: '1905',
  moduleCode: '1905/2',
  moduleNumber: 2,
  title: 'Certificate in Nutrition and Dietetics - Module II',
  sequenceOrder: 2,
  requirementRole: 'prerequisite_cert',
  papers: [
    {
      id: 'p-201',
      moduleId: 'm-1905-2',
      moduleCode: '1905/2',
      paperCode: '1905/201',
      paperNumber: '201',
      paperName: 'Communications Skills',
      paperType: 'theory',
      sortOrder: 1,
    },
  ],
};

const dipMod2: KnecModuleItem = {
  id: 'm-2916-2',
  courseFamily: '2916',
  moduleCode: '2916/2',
  moduleNumber: 2,
  title: 'Diploma in Nutrition and Dietetics - Module II',
  sequenceOrder: 4,
  requirementRole: 'transition_core',
  papers: [
    {
      id: 'p-2916-201',
      moduleId: 'm-2916-2',
      moduleCode: '2916/2',
      paperCode: '2916/201',
      paperNumber: '201',
      paperName: 'Basic Biochemistry and Introduction to Biostatistics',
      paperType: 'theory',
      sortOrder: 1,
    },
  ],
};

const dipMod3: KnecModuleItem = {
  id: 'm-2916-3',
  courseFamily: '2916',
  moduleCode: '2916/3',
  moduleNumber: 3,
  title: 'Diploma in Nutrition and Dietetics - Module III',
  sequenceOrder: 5,
  requirementRole: 'transition_core',
  papers: [
    {
      id: 'p-2916-307',
      moduleId: 'm-2916-3',
      moduleCode: '2916/3',
      paperCode: '2916/307',
      paperNumber: '307',
      paperName: 'Trade Project',
      paperType: 'trade_project',
      sortOrder: 7,
    },
  ],
};

const sharedModuleIds = new Set(['m-1905-1', 'm-1905-2']);

describe('KNEC CHN/CND -> DHNT/DNDT Transition Unification', () => {
  it('links CHN/CND records to DHNT/DNDT records accurately without false positives', () => {
    const groups = buildUnifiedTransitionGroups([
      {
        id: 'jostinah-chn',
        admissionNumber: 'CHN/J-2964/IC/24',
        fullName: 'MAGHANGA, WARIGHE JOSTINAH',
        programmeCode: 'CHN',
        lifecycleStatus: 'completed',
        kcseIndexNumber: '01101206/006',
        nationalIdNumber: '31495769',
      },
      {
        id: 'jostinah-dndt',
        admissionNumber: 'DNDT/J-7086/IC/26',
        fullName: 'MAGHANGA, JOSTINAH',
        programmeCode: 'DNDT',
        lifecycleStatus: 'active',
        kcseIndexNumber: '01101206/006',
        nationalIdNumber: '732721826',
      },
      {
        id: 'hannah-chn',
        admissionNumber: 'CHN/M-1847/IC/23',
        fullName: 'NGIGI, HANNAH NJERI',
        programmeCode: 'CHN',
        lifecycleStatus: 'completed',
        kcseIndexNumber: '07216107/150',
      },
      {
        id: 'hannah-dndt',
        admissionNumber: 'DNDT/J-7021/IC/26',
        fullName: 'NJERI, HANNAH',
        programmeCode: 'DNDT',
        lifecycleStatus: 'active',
        kcseIndexNumber: '07216107/150',
      },
      {
        id: 'barkita-chn',
        admissionNumber: 'CHN/S-2433/IC/23',
        fullName: 'WAMBUI, BARKITA WAMBUI',
        programmeCode: 'CHN',
        lifecycleStatus: 'completed',
      },
      {
        id: 'britiny-cnd',
        admissionNumber: 'CND/M-7752/IC/26',
        fullName: 'WAMBUI, BRITINY WAIRIMU',
        programmeCode: 'CND',
        lifecycleStatus: 'active',
      },
      {
        id: 'barkita-dndt',
        admissionNumber: 'DNDT/J-7170/IC/26',
        fullName: 'WAMBUI , BARKITA WAMBUI',
        programmeCode: 'DNDT',
        lifecycleStatus: 'active',
      },
      {
        id: 'external-dndt',
        admissionNumber: 'DHNT/S-6904/IC/25',
        fullName: 'RUTTO, JEROP MAUREEN',
        programmeCode: 'DHNT',
        lifecycleStatus: 'active',
        kcseIndexNumber: '33517205/070',
      },
    ]);

    expect(groups.peerByStudentId.get('jostinah-dndt')).toMatchObject({
      peerId: 'jostinah-chn',
      relationship: 'previous_cert',
    });
    expect(groups.peerByStudentId.get('jostinah-chn')).toMatchObject({
      peerId: 'jostinah-dndt',
      relationship: 'transition_diploma',
    });
    expect(groups.peerByStudentId.get('hannah-dndt')?.peerId).toBe('hannah-chn');
    expect(groups.peerByStudentId.get('barkita-dndt')?.peerId).toBe('barkita-chn');
    expect(groups.peerByStudentId.get('britiny-cnd')).toBeUndefined();
    expect(groups.peerByStudentId.get('external-dndt')).toBeUndefined();
  });

  it('gives Jostinah 2/2 completed on CHN and picks up DNDT strictly at 2916/2 and 2916/3', () => {
    const chnStatuses = [
      {
        studentId: 'jostinah-chn',
        moduleId: 'm-1905-1',
        status: 'completed' as const,
        completionSource: 'manual_override' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Completed CHN KNEC Module I',
      },
      {
        studentId: 'jostinah-chn',
        moduleId: 'm-1905-2',
        status: 'completed' as const,
        completionSource: 'manual_override' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Completed CHN KNEC Module II',
      },
    ];

    const dndtStatuses = [
      {
        studentId: 'jostinah-dndt',
        moduleId: 'm-1905-1',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jostinah-dndt',
        moduleId: 'm-1905-2',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jostinah-dndt',
        moduleId: 'm-2916-2',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jostinah-dndt',
        moduleId: 'm-2916-3',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
    ];

    const chnMerged = mergeUnifiedStoredStatuses({
      primaryStatuses: chnStatuses,
      peerStatuses: dndtStatuses,
      peerAdmissionNumber: 'DNDT/J-7086/IC/26',
      sharedModuleIds,
    });
    const chnProgress = deriveStudentKnecProgress({
      modules: [{ ...certMod1, requirementRole: 'core' }, { ...certMod2, requirementRole: 'core' }],
      storedStatuses: chnMerged,
      bookings: [],
    });

    expect(chnProgress.completedCount).toBe(2);
    expect(chnProgress.requiredCount).toBe(2);
    expect(chnProgress.completionPercent).toBe(100);
    expect(chnProgress.overallStatus).toBe('completed');

    const dndtMerged = mergeUnifiedStoredStatuses({
      primaryStatuses: dndtStatuses,
      peerStatuses: chnStatuses,
      peerAdmissionNumber: 'CHN/J-2964/IC/24',
      sharedModuleIds,
    });
    const dndtProgress = deriveStudentKnecProgress({
      modules: [certMod1, certMod2, dipMod2, dipMod3],
      storedStatuses: dndtMerged,
      bookings: [],
    });

    expect(dndtProgress.completedCount).toBe(2);
    expect(dndtProgress.requiredCount).toBe(4);
    expect(dndtProgress.items[0]?.status).toBe('completed');
    expect(dndtProgress.items[0]?.inheritedFromAdmissionNumber).toBe('CHN/J-2964/IC/24');
    expect(dndtProgress.items[1]?.status).toBe('completed');
    expect(dndtProgress.items[2]?.status).toBe('pending');
    expect(dndtProgress.items[3]?.status).toBe('pending');

    expect(getStudentNextBookableModules(dndtProgress.items).map((m) => m.module.moduleCode)).toEqual([
      '2916/2',
    ]);

    const afterDipM2 = deriveStudentKnecProgress({
      modules: [certMod1, certMod2, dipMod2, dipMod3],
      storedStatuses: dndtMerged.map((s) =>
        s.moduleId === 'm-2916-2' ? { ...s, status: 'completed' as const } : s,
      ),
      bookings: [],
    });
    expect(getStudentNextBookableModules(afterDipM2.items).map((m) => m.module.moduleCode)).toEqual([
      '2916/3',
    ]);

    const due = computeKnecDueCandidates({
      upcomingSlots: getUpcomingKnecSeriesSlots(new Date('2027-01-10T00:00:00Z'), 6),
      targetSeriesCode: 'all',
      students: [
        {
          studentId: 'jostinah-chn',
          admissionNumber: 'CHN/J-2964/IC/24',
          fullName: 'MAGHANGA, WARIGHE JOSTINAH',
          programmeId: 'p-chn',
          programmeCode: 'CHN',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CHN'),
          departmentName: 'HND',
          cohortName: 'CHN JAN/MAR 24',
          lifecycleStatus: 'completed',
          academicPhase: 'awaiting_graduation',
          knecIndexNumber: null,
          supersededByTransitionStudentId: 'jostinah-dndt',
          modules: chnProgress.items,
          bookings: [],
          requiredCount: chnProgress.requiredCount,
          completedCount: chnProgress.completedCount,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 0,
          completionPercent: 100,
          overallStatus: 'completed',
        },
        {
          studentId: 'jostinah-dndt',
          admissionNumber: 'DNDT/J-7086/IC/26',
          fullName: 'MAGHANGA, JOSTINAH',
          programmeId: 'p-dndt',
          programmeCode: 'DNDT',
          programmeName: 'Dip Transition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DNDT'),
          departmentName: 'HND',
          cohortName: 'DNDT JAN 26',
          cohortIntakeDate: '2026-01-05',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          modules: dndtProgress.items,
          bookings: [],
          requiredCount: dndtProgress.requiredCount,
          completedCount: dndtProgress.completedCount,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 2,
          completionPercent: 50,
          overallStatus: 'in_progress',
        },
      ],
    });

    expect(due.map((r) => `${r.admissionNumber}:${r.moduleCode}`)).toEqual([
      'DNDT/J-7086/IC/26:2916/2',
      'DNDT/J-7086/IC/26:2916/3',
    ]);
  });

  it('reconciles false omitted-baseline CHN statuses against explicit DNDT pending/booked records and avoids double due-forecasting', () => {
    const certOmittedStatuses = [
      {
        studentId: 'jane-chn',
        moduleId: 'm-1905-1',
        status: 'completed' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Baseline completed (omitted from Pending KNEC)',
      },
      {
        studentId: 'jane-chn',
        moduleId: 'm-1905-2',
        status: 'completed' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Baseline completed (omitted from Pending KNEC)',
      },
    ];

    const dndtExplicitStatuses = [
      {
        studentId: 'jane-dndt',
        moduleId: 'm-1905-1',
        status: 'booked' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jane-dndt',
        moduleId: 'm-1905-2',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jane-dndt',
        moduleId: 'm-2916-2',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
      {
        studentId: 'jane-dndt',
        moduleId: 'm-2916-3',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
    ];

    const novBooking: KnecBookingRecord = {
      id: 'b-nov-26',
      studentId: 'jane-dndt',
      seriesId: 'ser-nov-26',
      seriesName: 'November 2026',
      seriesCode: 'NOV-2026',
      seriesYear: 2026,
      seriesMonth: 'November',
      seriesStatus: 'in_progress',
      knecIndexNumber: '2071330072',
      bookingType: 'normal',
      bookingStatus: 'registered_knec',
      clearanceRef: 'ICMHS/KNEC/NOV-2026/8633',
      submittedAt: null,
      hodClearedAt: null,
      notes: null,
      papers: [
        {
          id: 'bp-101',
          bookingId: 'b-nov-26',
          moduleId: 'm-1905-1',
          moduleCode: '1905/1',
          paperId: 'p-101',
          paperCode: '1905/101',
          paperName: 'ICT',
          isResit: false,
          paperStatus: 'booked',
          grade: null,
          remarks: null,
        },
      ],
    };

    const certMerged = mergeUnifiedStoredStatuses({
      primaryStatuses: certOmittedStatuses,
      peerStatuses: dndtExplicitStatuses,
      peerAdmissionNumber: 'DNDT/S-8633/IC/26',
      sharedModuleIds,
    });
    const certProgress = deriveStudentKnecProgress({
      modules: [{ ...certMod1, requirementRole: 'core' }, { ...certMod2, requirementRole: 'core' }],
      storedStatuses: certMerged,
      bookings: mergeUnifiedBookings([], [novBooking]),
    });

    expect(certProgress.completedCount).toBe(0);
    expect(certProgress.items[0]?.status).toBe('booked');
    expect(certProgress.items[1]?.status).toBe('pending');
    expect(certProgress.overallStatus).toBe('booked');

    const dndtMerged = mergeUnifiedStoredStatuses({
      primaryStatuses: dndtExplicitStatuses,
      peerStatuses: certOmittedStatuses,
      peerAdmissionNumber: 'CHN/S-4211/IC/24',
      sharedModuleIds,
    });
    const dndtProgress = deriveStudentKnecProgress({
      modules: [certMod1, certMod2, dipMod2, dipMod3],
      storedStatuses: dndtMerged,
      bookings: [novBooking],
    });

    // Superseded CHN row must not appear alongside DNDT in Due for Next Series
    const due = computeKnecDueCandidates({
      upcomingSlots: getUpcomingKnecSeriesSlots(new Date('2027-01-10T00:00:00Z'), 6),
      targetSeriesCode: 'all',
      students: [
        {
          studentId: 'jane-chn',
          admissionNumber: 'CHN/S-4211/IC/24',
          fullName: 'KIOKO, JANE NDUTA',
          programmeId: 'p-chn',
          programmeCode: 'CHN',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CHN'),
          departmentName: 'HND',
          cohortName: 'CHN SEP 24',
          lifecycleStatus: 'completed',
          academicPhase: 'awaiting_graduation',
          knecIndexNumber: '2071330072',
          supersededByTransitionStudentId: 'jane-dndt',
          modules: certProgress.items,
          bookings: [novBooking],
          requiredCount: 2,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 1,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'booked',
        },
        {
          studentId: 'jane-dndt',
          admissionNumber: 'DNDT/S-8633/IC/26',
          fullName: 'KIOKO, JANE NDUTA',
          programmeId: 'p-dndt',
          programmeCode: 'DNDT',
          programmeName: 'Dip Transition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DNDT'),
          departmentName: 'HND',
          cohortName: 'DNDT SEPT 26',
          cohortIntakeDate: '2026-09-01',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: '2071330072',
          modules: dndtProgress.items,
          bookings: [novBooking],
          requiredCount: 4,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 1,
          pendingCount: 3,
          completionPercent: 0,
          overallStatus: 'booked',
        },
      ],
    });

    expect(due.every((r) => r.admissionNumber === 'DNDT/S-8633/IC/26')).toBe(true);
    expect(due.map((r) => `${r.moduleCode}:${r.seriesName}`)).toEqual([
      '1905/2:July 2027',
      '2916/2:March 2028',
      '2916/3:November 2028',
    ]);
  });

  it('prevents a stale submitted booking from trapping a student on a module marked completed on CHN, and merges index/biodata', () => {
    const chnManual = [
      {
        studentId: 'hannah-chn',
        moduleId: 'm-1905-1',
        status: 'completed' as const,
        completionSource: 'manual_override' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: null,
      },
      {
        studentId: 'hannah-chn',
        moduleId: 'm-1905-2',
        status: 'pending' as const,
        completionSource: 'manual_override' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: null,
      },
    ];
    const dndtDerived = [
      {
        studentId: 'hannah-dndt',
        moduleId: 'm-1905-1',
        status: 'booked' as const,
        completionSource: 'derived' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: null,
      },
      {
        studentId: 'hannah-dndt',
        moduleId: 'm-1905-2',
        status: 'pending' as const,
        completionSource: 'historical_import' as const,
        completedSeriesName: null,
        resitPaperCodes: [],
        notes: 'Not yet registered',
      },
    ];

    const merged = mergeUnifiedStoredStatuses({
      primaryStatuses: dndtDerived,
      peerStatuses: chnManual,
      peerAdmissionNumber: 'CHN/M-1847/IC/23',
      sharedModuleIds,
    });
    const progress = deriveStudentKnecProgress({
      modules: [certMod1, certMod2, dipMod2, dipMod3],
      storedStatuses: merged,
      bookings: [],
    });

    expect(progress.items[0]?.status).toBe('completed');
    expect(
      getStudentNextBookableModules(progress.items, new Set(['m-1905-1'])).map(
        (m) => m.module.moduleCode,
      ),
    ).toEqual(['1905/2']);

    expect(mergeUnifiedKnecIndexNumber(null, '2071330086', [])).toBe('2071330086');
    expect(
      mergeUnifiedBiodataFields(
        { kcseIndexNumber: null, nationalIdNumber: '123456', phoneNumber: '0700000000', birthCertificateEntryNumber: 'B1' },
        { kcseIndexNumber: '01101206/006', nationalIdNumber: null, phoneNumber: null, birthCertificateEntryNumber: null },
      ),
    ).toEqual({
      kcseIndexNumber: '01101206/006',
      nationalIdNumber: '123456',
      phoneNumber: '0700000000',
      birthCertificateEntryNumber: 'B1',
    });
  });
});
