import fs from 'node:fs';
import path from 'node:path';
import ExcelJS from 'exceljs';
import { describe, expect, it } from 'vitest';

import {
  buildBlankKnecRegistrationPdf,
  buildStudentKnecBookingPdf,
} from '@/features/knec/booking-pdf';
import { deriveKnecFormViewModel } from '@/features/knec/form-helpers';
import {
  canonicalKnecTrackLabel,
  deriveStudentKnecProgress,
  getStudentNextBookableModules,
  parseBookedPapersByModule,
  parseHistoricalProgressSheetRow,
  parseModuleTokenList,
} from '@/features/knec/domain';
import {
  computeKnecDueCandidates,
  getNextEligibleSeriesFromSitting,
  getUpcomingKnecSeriesSlots,
} from '@/features/knec/due-forecast';
import { calculateKnecBookingFee } from '@/features/knec/fee-calculator';
import {
  normalizeKnecCandidateNameTokens,
  parseKnecIndexImportDocument,
  parseKnecIndexImportFile,
  resolveKnecIndexEntryMatch,
  resolveStudentIdForKnecIndexEntry,
} from '@/features/knec/index-import';
import type { KnecBookingFormContext, KnecModuleItem } from '@/features/knec/types';
import { getMissingKnecBiodataFields, studentProfileSchema } from '@/features/student-portal/profile';

const sampleCertMod1: KnecModuleItem = {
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
    {
      id: 'p-102',
      moduleId: 'm-1905-1',
      moduleCode: '1905/1',
      paperCode: '1905/102',
      paperNumber: '102',
      paperName: 'Applied Sciences and Anatomy',
      paperType: 'theory',
      sortOrder: 2,
    },
  ],
};

const sampleCertMod2: KnecModuleItem = {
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
      paperName: 'Communication Skills',
      paperType: 'theory',
      sortOrder: 1,
    },
    {
      id: 'p-207',
      moduleId: 'm-1905-2',
      moduleCode: '1905/2',
      paperCode: '1905/207',
      paperNumber: '207',
      paperName: 'Trade Project',
      paperType: 'trade_project',
      sortOrder: 7,
    },
  ],
};

const sampleDipMod2: KnecModuleItem = {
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
      paperName: 'Basic Biochemistry',
      paperType: 'theory',
      sortOrder: 1,
    },
  ],
};

describe('KNEC Booking Engine & Progression Domain', () => {
  it('groups equivalent programmes CHN/CND, DHN/DND, and DHNT/DNDT transition tracks', () => {
    expect(canonicalKnecTrackLabel('CHN')).toBe(canonicalKnecTrackLabel('CND'));
    expect(canonicalKnecTrackLabel('DHN')).toBe(canonicalKnecTrackLabel('DND'));
    expect(canonicalKnecTrackLabel('DHNT')).toBe(canonicalKnecTrackLabel('DNDT'));
    expect(canonicalKnecTrackLabel('DNDT')).toContain('1905 Cert Modules + 2916 Mod II & III');
  });

  it('parses module tokens with resit tags and grouped paper codes including 207/307 trade projects', () => {
    expect(parseModuleTokenList('1905/1 (resit); 1905/2')).toEqual([
      { moduleCode: '1905/1', isResit: true },
      { moduleCode: '1905/2', isResit: false },
    ]);

    expect(
      parseBookedPapersByModule('1905/1: 102; 1905/2: 201,202,203,204,205,206,207'),
    ).toEqual({
      '1905/1': ['1905/102'],
      '1905/2': ['1905/201', '1905/202', '1905/203', '1905/204', '1905/205', '1905/206', '1905/207'],
    });

    const parsed = parseHistoricalProgressSheetRow([
      '232',
      'LAGAT, SANDRA CHEROTICH',
      'DHNT/S-6656/IC/25',
      'DHNT',
      'DHNT SEP 25',
      'On attachment',
      '1905/1; 1905/2; 2916/2; 2916/3',
      '1905/1; 1905/2; 2916/2; 2916/3',
      '4',
      '1905/1; 1905/2',
      '2916/2; 2916/3',
      '1905/1: 102; 1905/2: 201,202,203,204,205,206,207',
      'Not yet registered',
    ]);

    expect(parsed?.programmeCode).toBe('DHNT');
    expect(parsed?.registeredNov2026Modules).toEqual(['1905/1', '1905/2']);
    expect(parsed?.nov2026PapersByModule['1905/1']).toEqual(['1905/102']);
    expect(parsed?.nov2026PapersByModule['1905/2']).toContain('1905/207');
  });

  it('transitions module status from pending/resit -> booked -> completed as results arrive', () => {
    const progressWithResults = deriveStudentKnecProgress({
      modules: [sampleCertMod1, sampleCertMod2, sampleDipMod2],
      storedStatuses: [
        {
          moduleId: 'm-1905-1',
          status: 'resit',
          completionSource: 'historical_import',
          completedSeriesName: null,
          resitPaperCodes: ['1905/102'],
          notes: null,
        },
        {
          moduleId: 'm-1905-2',
          status: 'completed',
          completionSource: 'historical_import',
          completedSeriesName: 'July 2026',
          resitPaperCodes: [],
          notes: null,
        },
      ],
      bookings: [
        {
          id: 'b-1',
          studentId: 'stu-1',
          seriesId: 'ser-1',
          seriesName: 'November 2026',
          seriesCode: 'NOV-2026',
          seriesYear: 2026,
          seriesMonth: 'November',
          seriesStatus: 'results_released',
          knecIndexNumber: '40210045012',
          bookingType: 'resit',
          bookingStatus: 'results_recorded',
          clearanceRef: 'ICMHS/KNEC/NOV-2026/001',
          submittedAt: null,
          hodClearedAt: null,
          notes: null,
          papers: [
            {
              id: 'bp-1',
              bookingId: 'b-1',
              moduleId: 'm-1905-1',
              moduleCode: '1905/1',
              paperId: 'p-101',
              paperCode: '1905/101',
              paperName: 'ICT, Mathematics and Entrepreneurship',
              isResit: false,
              paperStatus: 'passed',
              grade: 'PASS',
              remarks: null,
            },
            {
              id: 'bp-2',
              bookingId: 'b-1',
              moduleId: 'm-1905-1',
              moduleCode: '1905/1',
              paperId: 'p-102',
              paperCode: '1905/102',
              paperName: 'Applied Sciences and Anatomy',
              isResit: true,
              paperStatus: 'passed',
              grade: 'PASS',
              remarks: null,
            },
          ],
        },
        {
          id: 'b-2',
          studentId: 'stu-1',
          seriesId: 'ser-2',
          seriesName: 'March 2027',
          seriesCode: 'MAR-2027',
          seriesYear: 2027,
          seriesMonth: 'March',
          seriesStatus: 'booking_open',
          knecIndexNumber: '40210045012',
          bookingType: 'normal',
          bookingStatus: 'submitted',
          clearanceRef: 'ICMHS/KNEC/MAR-2027/001',
          submittedAt: null,
          hodClearedAt: null,
          notes: null,
          papers: [
            {
              id: 'bp-3',
              bookingId: 'b-2',
              moduleId: 'm-2916-2',
              moduleCode: '2916/2',
              paperId: 'p-2916-201',
              paperCode: '2916/201',
              paperName: 'Basic Biochemistry',
              isResit: false,
              paperStatus: 'booked',
              grade: null,
              remarks: null,
            },
          ],
        },
      ],
    });

    expect(progressWithResults.completedCount).toBe(2);
    expect(progressWithResults.bookedCount).toBe(1);
    expect(progressWithResults.overallStatus).toBe('booked');
    expect(progressWithResults.items[0]?.status).toBe('completed');
    expect(progressWithResults.items[2]?.status).toBe('booked');
  });

  it('generates a valid KNEC booking and 5-office clearance PDF document', async () => {
    const context: KnecBookingFormContext = {
      student: {
        id: 'stu-1',
        fullName: 'LAGAT, SANDRA CHEROTICH',
        admissionNumber: 'DHNT/S-6656/IC/25',
        programmeCode: 'DHNT',
        programmeName: 'Diploma in Human Nutrition (Transition)',
        equivalentTrackLabel: canonicalKnecTrackLabel('DHNT'),
        departmentName: 'Human Nutrition and Dietetics',
        cohortName: 'DHNT SEP 25',
        knecIndexNumber: '40210045012',
      },
      booking: {
        id: 'b-1',
        studentId: 'stu-1',
        seriesId: 'ser-1',
        seriesName: 'March 2027',
        seriesCode: 'MAR-2027',
        seriesYear: 2027,
        seriesMonth: 'March',
        seriesStatus: 'booking_open',
        knecIndexNumber: '40210045012',
        bookingType: 'mixed',
        bookingStatus: 'submitted',
        clearanceRef: 'ICMHS/KNEC/MAR-2027/6656',
        submittedAt: null,
        hodClearedAt: null,
        notes: null,
        papers: [],
      },
      modulesSummary: [
        {
          moduleCode: '2916/2',
          moduleTitle: 'Diploma Module II',
          papers: [
            {
              paperCode: '2916/201',
              paperName: 'Basic Biochemistry and Introduction to Biostatistics',
              isResit: false,
              paperStatus: 'booked',
            },
          ],
        },
      ],
    };

    const countPdfPages = (pdf: Buffer) => pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length ?? 0;

    const buffer = await buildStudentKnecBookingPdf(context);
    expect(buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(buffer.length).toBeGreaterThan(2000);
    expect(countPdfPages(buffer)).toBe(1);
    expect('kcseIndexNumber' in context.student).toBe(false);
    expect('nationalIdNumber' in context.student).toBe(false);
    expect('phoneNumber' in context.student).toBe(false);
    expect('birthCertificateEntryNumber' in context.student).toBe(false);

    const vm = deriveKnecFormViewModel(context);
    expect(vm.isBlank).toBe(false);
    expect(vm.seriesWindow).toBe('mar_apr');
    expect(vm.seriesYear).toBe('2027');
    expect(vm.selectedModules).toEqual([2]);
    expect(vm.sittingType).toBe('mixed');

    const blankBuffer = await buildBlankKnecRegistrationPdf();
    expect(blankBuffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
    expect(blankBuffer.length).toBeGreaterThan(2000);
    expect(countPdfPages(blankBuffer)).toBe(1);
    expect(deriveKnecFormViewModel(null).isBlank).toBe(true);

    const eightPaperBuffer = await buildStudentKnecBookingPdf({
      ...context,
      modulesSummary: [
        {
          moduleCode: '2916/1',
          moduleTitle: 'Module I',
          papers: Array.from({ length: 8 }, (_, idx) => ({
            paperCode: `2916/10${idx + 1}`,
            paperName: `Nutrition & Dietetics Paper ${idx + 1}`,
            isResit: false,
            paperStatus: 'booked' as const,
          })),
        },
      ],
    });
    expect(countPdfPages(eightPaperBuffer)).toBe(1);
  });

  it('requires all 4 confidential KNEC Module I biodata fields in Student Profile', () => {
    expect(getMissingKnecBiodataFields(null)).toEqual([
      'KCSE Index Number',
      'National ID Number',
      'Phone Number',
      'Birth Certificate Entry Number',
    ]);

    expect(
      getMissingKnecBiodataFields({
        kcseIndexNumber: '12345678/001',
        nationalIdNumber: '38451200',
        phoneNumber: '0712345678',
        birthCertificateEntryNumber: '',
      }),
    ).toEqual(['Birth Certificate Entry Number']);

    expect(
      getMissingKnecBiodataFields({
        kcseIndexNumber: '12345678/001',
        nationalIdNumber: '38451200',
        phoneNumber: '0712345678',
        birthCertificateEntryNumber: 'B12345678',
      }),
    ).toEqual([]);

    const invalid = studentProfileSchema.safeParse({
      fullName: 'Amina Hassan',
      kcseIndexNumber: '12345678/001',
      nationalIdNumber: '38451200',
      phoneNumber: '0712345678',
      birthCertificateEntryNumber: '',
    });
    expect(invalid.success).toBe(false);

    const valid = studentProfileSchema.safeParse({
      fullName: 'Amina Hassan',
      kcseIndexNumber: '12345678/001',
      nationalIdNumber: '38451200',
      phoneNumber: '+254712345678',
      birthCertificateEntryNumber: 'BC-992014',
      email: '',
    });
    expect(valid.success).toBe(true);
  });

  it('parses bulk KNEC index number uploads from .csv and .xlsx registration rolls', async () => {
    const csv = [
      'Admission No.,Student Name,KNEC Index Number',
      'CND/S-5112/IC/25,Student One,40210045011',
      'DHN/S-6201/IC/25,Student Two,40210045022',
      'CND/S-5112/IC/25,Student One,40210045099',
    ].join('\n');

    const csvRows = await parseKnecIndexImportFile(Buffer.from(csv, 'utf8'), 'knec-indices.csv');
    expect(csvRows).toEqual([
      { admissionNumber: 'CND/S-5112/IC/25', knecIndexNumber: '40210045099' },
      { admissionNumber: 'DHN/S-6201/IC/25', knecIndexNumber: '40210045022' },
    ]);

    const wb = new ExcelJS.Workbook();
    const ws = wb.addWorksheet('KNEC Portal Roll');
    ws.addRow(['KNEC PORTAL REGISTRATION ROLL — MARCH 2027']);
    ws.addRow([
      'S/N',
      'Admission No.',
      'Student Name',
      'Course',
      'Cohort',
      'Series',
      'KCSE Index No.',
      'National ID No.',
      'Phone No.',
      'Birth Cert Entry No.',
      'Booked Modules',
      'Booked Papers',
      'Booking Status',
      'KNEC Index Number',
    ]);
    ws.addRow([
      1,
      'CND/S-5112/IC/25',
      'Student One',
      'CND',
      'CND MAY 25',
      'March 2027',
      '12345678/001',
      '38451200',
      '0712345678',
      'BC-992014',
      '1905/1',
      '1905/101, 1905/102',
      'hod_cleared',
      '40210045101',
    ]);
    ws.addRow([
      2,
      'DHN/S-6201/IC/25',
      'Student Two',
      'DHN',
      'DHN SEP 25',
      'March 2027',
      '87654321/002',
      '39451201',
      '0722000111',
      'BC-881122',
      '2916/1',
      '2916/101',
      'hod_cleared',
      '',
    ]);

    const xlsxBuffer = await wb.xlsx.writeBuffer();
    const xlsxRows = await parseKnecIndexImportFile(xlsxBuffer, 'KNEC_Registration_Roll.xlsx');
    expect(xlsxRows).toEqual([
      { admissionNumber: 'CND/S-5112/IC/25', knecIndexNumber: '40210045101' },
    ]);

    // Booked-template format with Admission No., Student Name, Booked Modules, Series, KNEC Index Number
    const simpleWb = new ExcelJS.Workbook();
    const simpleWs = simpleWb.addWorksheet('KNEC Index Template');
    simpleWs.addRow(['Admission No.', 'Student Name', 'Booked Modules', 'Series', 'KNEC Index Number']);
    simpleWs.addRow(['CHN/S-4680/IC/24', 'ABONG, JEMIMAH NARUMU', '1905/1', 'March 2027', '2071330075']);
    simpleWs.addRow(['DHN/S-6201/IC/25', 'NYANGE AMBROSE TUMNA', '2916/1', 'March 2027', '2071330020']);
    simpleWs.addRow(['CND/M-9000/IC/25', 'PENDING CANDIDATE', '1905/1', 'March 2027', '']);

    const simpleDoc = await parseKnecIndexImportDocument(
      await simpleWb.xlsx.writeBuffer(),
      'KNEC-Index-Template-MAR-2027.xlsx',
    );
    expect(simpleDoc.entries).toEqual([
      { admissionNumber: 'CHN/S-4680/IC/24', knecIndexNumber: '2071330075' },
      { admissionNumber: 'DHN/S-6201/IC/25', knecIndexNumber: '2071330020' },
    ]);

    // Official KNEC e-Registration spreadsheet format: INDEX NUMBER | GENDER | FULL NAME | COURSE | PP1..PP6
    const portalWb = new ExcelJS.Workbook();
    const portalWs = portalWb.addWorksheet('Marks reports');
    portalWs.addRow(['COURSEWORK MARKS REPORT']);
    portalWs.addRow(['Examination: TECH 2026 NOVEMBER']);
    portalWs.addRow(['INDEX NUMBER', 'GENDER', 'FULL NAME', 'COURSE', 'PP1', 'PP2', 'PP3']);
    portalWs.addRow(['2071330001', 'F', 'JOHN KANANA SHARON', '1904', '201-', '202-', '203-']);
    portalWs.addRow(['2071330020', 'M', 'NYANGE AMBROSE TUMNA', '2916', '101-86', '102-66', '103-60']);
    portalWs.addRow(['2071330027', 'F', 'NJERU JASMIN WAMUNENE', '1905', '101-58', '102-54', '103-52']);

    const portalDoc = await parseKnecIndexImportDocument(
      await portalWb.xlsx.writeBuffer(),
      'KNEC_Portal_Export.xlsx',
    );
    expect(portalDoc.format).toBe('knec_portal_report');
    expect(portalDoc.examSeriesMonth).toBe('November');
    expect(portalDoc.examSeriesYear).toBe(2026);
    expect(portalDoc.skippedOtherCourseRows).toBe(1);
    expect(portalDoc.entries).toEqual([
      {
        knecIndexNumber: '2071330020',
        fullName: 'NYANGE AMBROSE TUMNA',
        gender: 'M',
        courseCode: '2916',
        paperCodes: ['2916/101', '2916/102', '2916/103'],
      },
      {
        knecIndexNumber: '2071330027',
        fullName: 'NJERU JASMIN WAMUNENE',
        gender: 'F',
        courseCode: '1905',
        paperCodes: ['1905/101', '1905/102', '1905/103'],
      },
    ]);

    // Real PDF under KNEC Data folder (Centre dashboard _ KNEC e-Registration.pdf)
    const samplePdfPath = path.join(
      process.cwd(),
      'KNEC Data',
      'Centre dashboard _ KNEC e-Registration.pdf',
    );
    if (fs.existsSync(samplePdfPath)) {
      const pdfBytes = fs.readFileSync(samplePdfPath);
      const parsedPdf = await parseKnecIndexImportDocument(
        pdfBytes,
        'Centre dashboard _ KNEC e-Registration.pdf',
      );
      expect(parsedPdf.format).toBe('knec_portal_report');
      expect(parsedPdf.examSeriesMonth).toBe('November');
      expect(parsedPdf.examSeriesYear).toBe(2026);
      expect(parsedPdf.entries.length).toBe(61);
      expect(parsedPdf.skippedOtherCourseRows).toBe(66);
      expect(parsedPdf.entries[0]).toEqual({
        knecIndexNumber: '2071330020',
        fullName: 'NYANGE AMBROSE TUMNA',
        gender: 'M',
        courseCode: '2916',
        paperCodes: ['2916/101', '2916/102', '2916/103', '2916/104', '2916/105', '2916/106'],
      });
    }

    // Disambiguation: CHN vs DNDT transition record + initial/concatenated name variants
    const matchCandidates = [
      {
        id: 'stu-chn-old',
        admissionNumber: 'CHN/S-4211/IC/24',
        fullName: 'KIOKO, JANE NDUTA',
        programmeCode: 'CHN',
        lifecycleStatus: 'completed',
        academicPhase: 'awaiting_graduation',
        tokens: normalizeKnecCandidateNameTokens('KIOKO, JANE NDUTA'),
        hasBookingInTargetSeries: false,
        hasAnyBooking: false,
      },
      {
        id: 'stu-dndt-active',
        admissionNumber: 'DNDT/S-8633/IC/26',
        fullName: 'KIOKO, JANE NDUTA',
        programmeCode: 'DNDT',
        lifecycleStatus: 'active',
        academicPhase: 'in_class',
        tokens: normalizeKnecCandidateNameTokens('KIOKO, JANE NDUTA'),
        hasBookingInTargetSeries: true,
        hasAnyBooking: true,
      },
      {
        id: 'stu-concat',
        admissionNumber: 'CHN/S-2656/IC/23',
        fullName: 'KIMATHI, LUCIE MAKENA',
        programmeCode: 'CHN',
        lifecycleStatus: 'completed',
        academicPhase: 'awaiting_graduation',
        tokens: normalizeKnecCandidateNameTokens('KIMATHI, LUCIE MAKENA'),
        hasBookingInTargetSeries: true,
        hasAnyBooking: true,
      },
      {
        id: 'stu-initial',
        admissionNumber: 'DHNT/M-5603/IC/25',
        fullName: 'MWANZIA, DINNAR NDANU',
        programmeCode: 'DHNT',
        lifecycleStatus: 'completed',
        academicPhase: 'awaiting_graduation',
        tokens: normalizeKnecCandidateNameTokens('MWANZIA, DINNAR NDANU'),
        hasBookingInTargetSeries: true,
        hasAnyBooking: true,
      },
    ];
    const admMap = new Map(matchCandidates.map((c) => [c.admissionNumber.toLowerCase(), c.id]));

    expect(
      resolveStudentIdForKnecIndexEntry(
        { knecIndexNumber: '2071330072', fullName: 'KIOKO JANE NDUTA', courseCode: '1905' },
        matchCandidates,
        admMap,
      ),
    ).toBe('stu-dndt-active');
    expect(
      resolveStudentIdForKnecIndexEntry(
        { knecIndexNumber: '2071330059', fullName: 'LUCIEMAKENA KIMATHI', courseCode: '1905' },
        matchCandidates,
        admMap,
      ),
    ).toBe('stu-concat');
    expect(
      resolveStudentIdForKnecIndexEntry(
        { knecIndexNumber: '2071330115', fullName: 'MWANZIA D NDANU', courseCode: '2916' },
        matchCandidates,
        admMap,
      ),
    ).toBe('stu-initial');

    // Ambiguity guard: two different students booked in the SAME series with identical names must be flagged as ambiguous rather than misassigned
    const sameSeriesTie = resolveKnecIndexEntryMatch(
      { knecIndexNumber: '2071330999', fullName: 'ABUBAKAR FATMA MOHAMED' },
      [
        {
          id: 'stu-fatma-1',
          admissionNumber: 'CHN/S-2699/IC/23',
          fullName: 'ABUBAKAR, FATMA MOHAMED',
          programmeCode: 'CHN',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          tokens: normalizeKnecCandidateNameTokens('ABUBAKAR, FATMA MOHAMED'),
          hasBookingInTargetSeries: true,
          hasAnyBooking: true,
        },
        {
          id: 'stu-fatma-2',
          admissionNumber: 'DHNT/S-6890/IC/25',
          fullName: 'ABUBAKAR, FATMA MOHAMED',
          programmeCode: 'DHNT',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          tokens: normalizeKnecCandidateNameTokens('ABUBAKAR, FATMA MOHAMED'),
          hasBookingInTargetSeries: true,
          hasAnyBooking: true,
        },
      ],
      new Map(),
    );
    expect(sameSeriesTie).toEqual({ studentId: null, reason: 'ambiguous' });

    // Booked paper overlap disambiguates same-series duplicate names cleanly
    const paperMatch = resolveKnecIndexEntryMatch(
      {
        knecIndexNumber: '2071330888',
        fullName: 'ABUBAKAR FATMA MOHAMED',
        courseCode: '2916',
        paperCodes: ['2916/201', '2916/202'],
      },
      [
        {
          id: 'stu-fatma-cert',
          admissionNumber: 'CHN/S-2699/IC/23',
          fullName: 'ABUBAKAR, FATMA MOHAMED',
          programmeCode: 'CHN',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          tokens: normalizeKnecCandidateNameTokens('ABUBAKAR, FATMA MOHAMED'),
          hasBookingInTargetSeries: true,
          hasAnyBooking: true,
          bookedPaperCodes: ['1905/201', '1905/202'],
        },
        {
          id: 'stu-fatma-dip',
          admissionNumber: 'DHNT/S-6890/IC/25',
          fullName: 'ABUBAKAR, FATMA MOHAMED',
          programmeCode: 'DHNT',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          tokens: normalizeKnecCandidateNameTokens('ABUBAKAR, FATMA MOHAMED'),
          hasBookingInTargetSeries: true,
          hasAnyBooking: true,
          bookedPaperCodes: ['2916/201', '2916/202'],
        },
      ],
      new Map(),
    );
    expect(paperMatch).toEqual({ studentId: 'stu-fatma-dip' });
  });

  it('computes KNEC exam fees matching KNEC_Fees_Calculator_ICMHS.xlsx rates', () => {
    const certM1 = calculateKnecBookingFee({
      programmeCode: 'CND',
      papers: Array.from({ length: 6 }, (_, i) => ({
        moduleCode: '1905/1',
        paperCode: `1905/10${i + 1}`,
        isResit: false,
      })),
    });
    expect(certM1.totalFee).toBe(9200);
    expect(certM1.knecRemittanceFee).toBe(7200);

    const certM2 = calculateKnecBookingFee({
      programmeCode: 'CND',
      papers: [
        ...Array.from({ length: 6 }, (_, i) => ({
          moduleCode: '1905/2',
          paperCode: `1905/20${i + 1}`,
          isResit: false,
        })),
        { moduleCode: '1905/2', paperCode: '1905/207', paperName: 'Trade Project', isResit: false },
      ],
    });
    expect(certM2.totalFee).toBe(10650);
    expect(certM2.projectFee).toBe(450);

    const dipM1 = calculateKnecBookingFee({
      programmeCode: 'DHN',
      papers: Array.from({ length: 6 }, (_, i) => ({
        moduleCode: '2916/1',
        paperCode: `2916/10${i + 1}`,
        isResit: false,
      })),
    });
    expect(dipM1.totalFee).toBe(11600);

    const dipM2 = calculateKnecBookingFee({
      programmeCode: 'DNDT',
      papers: Array.from({ length: 5 }, (_, i) => ({
        moduleCode: '2916/2',
        paperCode: `2916/20${i + 1}`,
        isResit: false,
      })),
    });
    expect(dipM2.totalFee).toBe(10250);

    const dipM3 = calculateKnecBookingFee({
      programmeCode: 'DHNT',
      papers: [
        ...Array.from({ length: 6 }, (_, i) => ({
          moduleCode: '2916/3',
          paperCode: `2916/30${i + 1}`,
          isResit: false,
        })),
        { moduleCode: '2916/3', paperCode: '2916/307', paperName: 'Trade Project', isResit: false },
      ],
    });
    expect(dipM3.totalFee).toBe(13400);
    expect(dipM3.knecRemittanceFee).toBe(11400);

    const certResit2 = calculateKnecBookingFee({
      programmeCode: 'CHN',
      papers: [
        { moduleCode: '1905/1', paperCode: '1905/102', isResit: true },
        { moduleCode: '1905/1', paperCode: '1905/103', isResit: true },
      ],
    });
    expect(certResit2.mode).toBe('referral');
    expect(certResit2.totalFee).toBe(5300);

    const dipResit1 = calculateKnecBookingFee({
      programmeCode: 'DHNT',
      papers: [{ moduleCode: '2916/2', paperCode: '2916/201', isResit: true }],
    });
    expect(dipResit1.mode).toBe('referral');
    expect(dipResit1.totalFee).toBe(3300);
  });

  it('forecasts students due for March, July, and November KNEC series', () => {
    const slots = getUpcomingKnecSeriesSlots(new Date('2026-11-28T10:00:00Z'), 9);
    expect(slots.slice(0, 4).map((s) => s.seriesName)).toEqual([
      'March 2027',
      'July 2027',
      'November 2027',
      'March 2028',
    ]);

    const dipMod1Completed: KnecModuleItem = {
      id: 'm-2916-1',
      courseFamily: '2916',
      moduleCode: '2916/1',
      moduleNumber: 1,
      title: 'Diploma Module I',
      sequenceOrder: 1,
      requirementRole: 'core',
      papers: [
        {
          id: 'p-2916-101',
          moduleId: 'm-2916-1',
          moduleCode: '2916/1',
          paperCode: '2916/101',
          paperNumber: '101',
          paperName: 'Applied Sciences',
          paperType: 'theory',
          sortOrder: 1,
        },
      ],
    };

    const dipMod2Pending: KnecModuleItem = {
      id: 'm-2916-2',
      courseFamily: '2916',
      moduleCode: '2916/2',
      moduleNumber: 2,
      title: 'Diploma Module II',
      sequenceOrder: 3,
      requirementRole: 'transition_core',
      papers: [
        {
          id: 'p-2916-201',
          moduleId: 'm-2916-2',
          moduleCode: '2916/2',
          paperCode: '2916/201',
          paperNumber: '201',
          paperName: 'Basic Biochemistry',
          paperType: 'theory',
          sortOrder: 1,
        },
      ],
    };

    const dipMod3Pending: KnecModuleItem = {
      id: 'm-2916-3',
      courseFamily: '2916',
      moduleCode: '2916/3',
      moduleNumber: 3,
      title: 'Diploma Module III',
      sequenceOrder: 4,
      requirementRole: 'core',
      papers: [
        {
          id: 'p-2916-307',
          moduleId: 'm-2916-3',
          moduleCode: '2916/3',
          paperCode: '2916/307',
          paperNumber: '307',
          paperName: 'Trade Project',
          paperType: 'trade_project',
          sortOrder: 1,
        },
      ],
    };

    const dueList = computeKnecDueCandidates({
      upcomingSlots: slots,
      targetSeriesCode: 'all',
      students: [
        {
          studentId: 'stu-resit',
          admissionNumber: 'CHN/M-001/IC/25',
          fullName: 'Resit Candidate',
          programmeId: 'p1',
          programmeCode: 'CHN',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CHN'),
          departmentName: 'HND',
          cohortName: 'CHN MAY 25',
          cohortIntakeDate: '2025-05-05',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: sampleCertMod1,
              status: 'resit',
              completionSource: 'historical_import',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: ['1905/102'],
              notes: null,
            },
            {
              module: sampleCertMod2,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 2,
          completedCount: 0,
          resitCount: 1,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'resit_pending',
        },
        {
          studentId: 'stu-jan26-m1',
          admissionNumber: 'CND/J-101/IC/26',
          fullName: 'Jan 26 Module 1 Four Semesters',
          programmeId: 'p1',
          programmeCode: 'CND',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CND'),
          departmentName: 'HND',
          cohortName: 'CND JAN/MAR 26',
          cohortIntakeDate: '2026-01-05',
          cohortPeriodNumber: 3,
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: sampleCertMod1,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 1,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'not_started',
        },
        {
          studentId: 'stu-may26',
          admissionNumber: 'CND/M-202/IC/26',
          fullName: 'May 26 Module 1 Four Semesters',
          programmeId: 'p1',
          programmeCode: 'CND',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CND'),
          departmentName: 'HND',
          cohortName: 'CND MAY 26',
          cohortIntakeDate: '2026-05-04',
          cohortPeriodNumber: 2,
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: ['National ID Number'],
          modules: [
            {
              module: sampleCertMod1,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 1,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'not_started',
        },
        {
          studentId: 'stu-sep25-y2',
          admissionNumber: 'DND/S-303/IC/25',
          fullName: 'Sept 25 Module 2 Year 2',
          programmeId: 'p2',
          programmeCode: 'DND',
          programmeName: 'Dip Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DND'),
          departmentName: 'HND',
          cohortName: 'DND SEPT 25',
          cohortIntakeDate: '2025-09-03',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: dipMod1Completed,
              status: 'completed',
              completionSource: 'historical_import',
              completedSeriesName: 'July 2026',
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: dipMod2Pending,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 2,
          completedCount: 1,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 50,
          overallStatus: 'in_progress',
        },
        {
          studentId: 'stu-may24-y3',
          admissionNumber: 'DHN/M-404/IC/24',
          fullName: 'May 24 Module 3 Year 3',
          programmeId: 'p2',
          programmeCode: 'DHN',
          programmeName: 'Dip Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DHN'),
          departmentName: 'HND',
          cohortName: 'DHN MAY 24',
          cohortIntakeDate: '2024-05-03',
          lifecycleStatus: 'active',
          academicPhase: 'attachment',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: dipMod1Completed,
              status: 'completed',
              completionSource: 'historical_import',
              completedSeriesName: 'July 2025',
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: dipMod2Pending,
              status: 'completed',
              completionSource: 'historical_import',
              completedSeriesName: 'July 2026',
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: dipMod3Pending,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 3,
          completedCount: 2,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 67,
          overallStatus: 'in_progress',
        },
        {
          studentId: 'stu-dhnt-m2',
          admissionNumber: 'DHNT/S-505/IC/25',
          fullName: 'Transition Cert M2 Completed',
          programmeId: 'p3',
          programmeCode: 'DHNT',
          programmeName: 'Dip Nutrition Transition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DHNT'),
          departmentName: 'HND',
          cohortName: 'DHNT SEP 25',
          cohortIntakeDate: '2025-09-01',
          lifecycleStatus: 'active',
          academicPhase: 'attachment',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: sampleCertMod1,
              status: 'completed',
              completionSource: 'historical_import',
              completedSeriesName: 'March 2025',
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: sampleCertMod2,
              status: 'completed',
              completionSource: 'historical_import',
              completedSeriesName: 'July 2026',
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: dipMod2Pending,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 3,
          completedCount: 2,
          resitCount: 0,
          bookedCount: 0,
          pendingCount: 1,
          completionPercent: 67,
          overallStatus: 'in_progress',
        },
      ],
    });

    expect(getNextEligibleSeriesFromSitting('March', 2027).seriesName).toBe('November 2027');
    expect(getNextEligibleSeriesFromSitting('July', 2026).seriesName).toBe('March 2027');
    expect(getNextEligibleSeriesFromSitting('July', 2027).seriesName).toBe('March 2028');
    expect(getNextEligibleSeriesFromSitting('November', 2026).seriesName).toBe('July 2027');

    expect(dueList).toEqual([
      expect.objectContaining({
        studentName: 'Resit Candidate',
        admissionNumber: 'CHN/M-001/IC/25',
        moduleCode: '1905/1',
        seriesName: 'March 2027',
        dueType: 'resit',
        advisedFeeKes: 2650,
      }),
      expect.objectContaining({
        studentName: 'Sept 25 Module 2 Year 2',
        admissionNumber: 'DND/S-303/IC/25',
        moduleCode: '2916/2',
        seriesName: 'March 2027',
        dueType: 'normal',
      }),
      expect.objectContaining({
        studentName: 'Transition Cert M2 Completed',
        admissionNumber: 'DHNT/S-505/IC/25',
        moduleCode: '2916/2',
        seriesName: 'March 2027',
        dueType: 'normal',
      }),
      expect.objectContaining({
        studentName: 'May 24 Module 3 Year 3',
        admissionNumber: 'DHN/M-404/IC/24',
        moduleCode: '2916/3',
        seriesName: 'March 2027',
        dueType: 'normal',
      }),
      expect.objectContaining({
        studentName: 'Jan 26 Module 1 Four Semesters',
        admissionNumber: 'CND/J-101/IC/26',
        moduleCode: '1905/1',
        seriesName: 'July 2027',
        dueType: 'normal',
        advisedFeeKes: 5200,
      }),
      expect.objectContaining({
        studentName: 'May 26 Module 1 Four Semesters',
        admissionNumber: 'CND/M-202/IC/26',
        moduleCode: '1905/1',
        seriesName: 'November 2027',
        dueType: 'normal',
        advisedFeeKes: 5200,
      }),
      expect.objectContaining({
        studentName: 'Resit Candidate',
        admissionNumber: 'CHN/M-001/IC/25',
        moduleCode: '1905/2',
        seriesName: 'November 2027',
        dueType: 'normal',
      }),
    ]);

    const marchAndJulySittingProgression = computeKnecDueCandidates({
      upcomingSlots: getUpcomingKnecSeriesSlots(new Date('2027-01-10T00:00:00Z'), 6),
      targetSeriesCode: 'all',
      students: [
        {
          studentId: 'stu-mar27-booked',
          admissionNumber: 'CND/M-601/IC/25',
          fullName: 'March 2027 Candidate',
          programmeId: 'p1',
          programmeCode: 'CND',
          programmeName: 'Cert Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('CND'),
          departmentName: 'HND',
          cohortName: 'CND MAY 25',
          cohortIntakeDate: '2025-05-05',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: sampleCertMod1,
              status: 'booked',
              completionSource: 'booking_results',
              completedSeriesName: null,
              activeSeriesName: 'March 2027',
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: sampleCertMod2,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 2,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 1,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'booked',
        },
        {
          studentId: 'stu-jul27-booked',
          admissionNumber: 'DHN/S-602/IC/25',
          fullName: 'July 2027 Candidate',
          programmeId: 'p2',
          programmeCode: 'DHN',
          programmeName: 'Dip Nutrition',
          equivalentTrackLabel: canonicalKnecTrackLabel('DHN'),
          departmentName: 'HND',
          cohortName: 'DHN SEP 25',
          cohortIntakeDate: '2025-09-01',
          lifecycleStatus: 'active',
          academicPhase: 'in_class',
          knecIndexNumber: null,
          missingProfileFields: [],
          modules: [
            {
              module: dipMod1Completed,
              status: 'booked',
              completionSource: 'booking_results',
              completedSeriesName: null,
              activeSeriesName: 'July 2027',
              resitPaperCodes: [],
              notes: null,
            },
            {
              module: dipMod2Pending,
              status: 'pending',
              completionSource: 'derived',
              completedSeriesName: null,
              activeSeriesName: null,
              resitPaperCodes: [],
              notes: null,
            },
          ],
          bookings: [],
          requiredCount: 2,
          completedCount: 0,
          resitCount: 0,
          bookedCount: 1,
          pendingCount: 1,
          completionPercent: 0,
          overallStatus: 'booked',
        },
      ],
    });

    expect(
      marchAndJulySittingProgression.map((r) => `${r.admissionNumber}:${r.seriesName}`),
    ).toEqual([
      'CND/M-601/IC/25:November 2027',
      'DHN/S-602/IC/25:March 2028',
    ]);

    const onlyJuly2027 = computeKnecDueCandidates({
      upcomingSlots: slots,
      targetSeriesCode: 'JUL-2027',
      students: dueList.map((row) => ({
        studentId: row.studentId,
        admissionNumber: row.admissionNumber,
        fullName: row.studentName,
        programmeId: null,
        programmeCode: row.programmeCode,
        programmeName: row.programmeCode,
        equivalentTrackLabel: canonicalKnecTrackLabel(row.programmeCode),
        departmentName: 'HND',
        cohortName: row.cohortName,
        cohortIntakeDate:
          row.cohortName === 'CND JAN/MAR 26'
            ? '2026-01-05'
            : row.cohortName === 'CND MAY 26'
              ? '2026-05-04'
              : row.cohortName === 'DHN MAY 24'
                ? '2024-05-03'
                : row.cohortName === 'DND SEPT 25'
                  ? '2025-09-03'
                  : '2025-05-05',
        cohortPeriodNumber:
          row.cohortName === 'CND JAN/MAR 26'
            ? 3
            : row.cohortName === 'CND MAY 26'
              ? 2
              : undefined,
        lifecycleStatus: 'active',
        academicPhase: row.cohortName === 'DHN MAY 24' ? 'attachment' : 'in_class',
        knecIndexNumber: null,
        missingProfileFields: [],
        modules:
          row.programmeCode === 'DHNT'
            ? [
                {
                  module: sampleCertMod2,
                  status: 'completed',
                  completionSource: 'historical_import',
                  completedSeriesName: 'July 2026',
                  activeSeriesName: null,
                  resitPaperCodes: [],
                  notes: null,
                },
                {
                  module: dipMod2Pending,
                  status: 'pending',
                  completionSource: 'derived',
                  completedSeriesName: null,
                  activeSeriesName: null,
                  resitPaperCodes: [],
                  notes: null,
                },
              ]
            : [
                {
                  module:
                    row.moduleCode === '2916/3'
                      ? dipMod3Pending
                      : row.moduleCode === '2916/2'
                        ? dipMod2Pending
                        : sampleCertMod1,
                  status: row.dueType === 'resit' ? 'resit' : 'pending',
                  completionSource: 'derived',
                  completedSeriesName: null,
                  activeSeriesName: null,
                  resitPaperCodes: row.resitPaperCodes,
                  notes: null,
                },
              ],
        bookings: [],
        requiredCount: 1,
        completedCount: 0,
        resitCount: row.dueType === 'resit' ? 1 : 0,
        bookedCount: 0,
        pendingCount: row.dueType === 'resit' ? 0 : 1,
        completionPercent: 0,
        overallStatus: row.dueType === 'resit' ? 'resit_pending' : 'not_started',
      })),
    });

    expect(onlyJuly2027.map((r) => `${r.admissionNumber}:${r.seriesName}`)).toEqual([
      'CND/J-101/IC/26:July 2027',
    ]);
  });

  it('restricts student booking visibility and submission to their immediate next KNEC module', () => {
    const baseMods = [
      {
        module: sampleCertMod1,
        status: 'pending' as const,
        completionSource: 'derived' as const,
        completedSeriesName: null,
        activeSeriesName: null,
        resitPaperCodes: [],
        notes: null,
      },
      {
        module: sampleCertMod2,
        status: 'pending' as const,
        completionSource: 'derived' as const,
        completedSeriesName: null,
        activeSeriesName: null,
        resitPaperCodes: [],
        notes: null,
      },
    ];

    expect(getStudentNextBookableModules(baseMods).map((m) => m.module.moduleCode)).toEqual([
      '1905/1',
    ]);

    expect(
      getStudentNextBookableModules([
        { ...baseMods[0], status: 'completed' },
        baseMods[1],
      ]).map((m) => m.module.moduleCode),
    ).toEqual(['1905/2']);

    expect(
      getStudentNextBookableModules([
        { ...baseMods[0], status: 'resit', resitPaperCodes: ['1905/102'] },
        baseMods[1],
      ]).map((m) => m.module.moduleCode),
    ).toEqual(['1905/1']);

    // Already booked in open series stays editable
    expect(
      getStudentNextBookableModules(
        [{ ...baseMods[0], status: 'booked' }, baseMods[1]],
        new Set([sampleCertMod1.id]),
      ).map((m) => m.module.moduleCode),
    ).toEqual(['1905/1']);

    // Booked in another past/in-progress series exposes next pending module for next series
    expect(
      getStudentNextBookableModules([{ ...baseMods[0], status: 'booked' }, baseMods[1]]).map(
        (m) => m.module.moduleCode,
      ),
    ).toEqual(['1905/2']);
  });
});
