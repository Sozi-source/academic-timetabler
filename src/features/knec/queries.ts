import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import { requireHodAccess } from '@/features/auth/authorization';
import { getMissingKnecBiodataFields } from '@/features/student-portal/profile';
import { createAdminClient } from '@/lib/supabase/admin';

import {
  canonicalKnecTrackLabel,
  deriveStudentKnecProgress,
  type StoredModuleStatusInput,
} from './domain';
import { compareKnecSeriesDesc, type KnecSittingMonth } from './submissions';
import {
  fetchDepartmentStudentsForKnec,
  resolveUnifiedPeerForStudent,
  toTransitionMatchInputs,
} from './transition-sync';
import {
  buildUnifiedTransitionGroups,
  isSharedTransitionModuleCode,
  mergeUnifiedBiodataFields,
  mergeUnifiedBookings,
  mergeUnifiedKnecIndexNumber,
  mergeUnifiedStoredStatuses,
  type StoredStatusWithMeta,
} from './unification';
import type {
  KnecBookingFormContext,
  KnecBookingPaperRecord,
  KnecBookingRecord,
  KnecBookingStatus,
  KnecExamSeriesItem,
  KnecExamSeriesStatus,
  KnecModuleCompletionSource,
  KnecModuleItem,
  KnecModuleStatus,
  KnecPaperItem,
  KnecPaperResultStatus,
  KnecSittingOutcome,
  KnecSubmissionApprovalStatus,
  LinkedKnecTransitionRecord,
  StudentKnecDetailSubmission,
  StudentKnecSummary,
} from './types';

type Relation<T> = T | T[] | null;
function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

const PAGE_SIZE = 1000;

async function fetchAll<T>(
  build: () => { range: (from: number, to: number) => PromiseLike<{ data: unknown; error: { message: string } | null }> },
  label: string,
): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await build().range(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(`Unable to load ${label}: ${error.message}`);
    const page = (data ?? []) as T[];
    out.push(...page);
    if (page.length < PAGE_SIZE) break;
  }
  return out;
}

interface CatalogModuleRow {
  id: string;
  course_family: string;
  module_code: string;
  module_number: number;
  title: string;
  sequence_order: number;
}

interface CatalogPaperRow {
  id: string;
  module_id: string;
  paper_code: string;
  paper_number: string;
  paper_name: string;
  paper_type: 'theory' | 'practice' | 'trade_project' | 'coursework';
  sort_order: number;
}

interface ProgrammeRuleRow {
  programme_code: string;
  module_id: string;
  requirement_role: 'core' | 'prerequisite_cert' | 'transition_core';
  display_order: number;
}

interface ExamSeriesRow {
  id: string;
  series_code: string;
  series_name: string;
  series_month: string;
  series_year: number;
  status: KnecExamSeriesStatus;
  booking_opens_on: string | null;
  booking_closes_on: string | null;
  notes: string | null;
}

interface StoredStatusRow {
  student_id: string;
  module_id: string;
  status: KnecModuleStatus;
  completion_source: KnecModuleCompletionSource;
  completed_series_id: string | null;
  knec_index_number: string | null;
  resit_paper_codes: string[] | null;
  notes: string | null;
  updated_at?: string | null;
}

interface DetailSubmissionRow {
  id: string;
  student_id: string;
  module_id: string;
  series_id: string | null;
  series_month: KnecSittingMonth;
  series_year: number;
  knec_index_number: string;
  sitting_outcome: KnecSittingOutcome;
  failed_paper_codes: string[] | null;
  student_notes: string | null;
  approval_status: KnecSubmissionApprovalStatus;
  review_notes: string | null;
  reviewed_at: string | null;
  submitted_at: string;
}

interface BookingRow {
  id: string;
  student_id: string;
  series_id: string;
  knec_index_number: string | null;
  booking_type: 'normal' | 'resit' | 'mixed' | 'historical';
  booking_status: KnecBookingStatus;
  clearance_ref: string | null;
  submitted_at: string | null;
  hod_cleared_at: string | null;
  notes: string | null;
  created_at: string;
}

interface BookingPaperRow {
  id: string;
  booking_id: string;
  student_id: string;
  series_id: string;
  module_id: string;
  paper_id: string | null;
  paper_code: string;
  paper_name: string;
  is_resit: boolean;
  paper_status: KnecPaperResultStatus;
  grade: string | null;
  remarks: string | null;
}

export async function loadDepartmentKnecCatalog(admin: SupabaseClient, departmentId: string) {
  const [moduleRows, paperRows, ruleRows, seriesRows] = await Promise.all([
    fetchAll<CatalogModuleRow>(
      () =>
        admin
          .from('knec_modules')
          .select('id,course_family,module_code,module_number,title,sequence_order')
          .eq('department_id', departmentId)
          .eq('is_active', true)
          .order('sequence_order', { ascending: true }),
      'KNEC modules',
    ),
    fetchAll<CatalogPaperRow>(
      () =>
        admin
          .from('knec_papers')
          .select('id,module_id,paper_code,paper_number,paper_name,paper_type,sort_order')
          .eq('department_id', departmentId)
          .eq('is_active', true)
          .order('sort_order', { ascending: true }),
      'KNEC papers',
    ),
    fetchAll<ProgrammeRuleRow>(
      () =>
        admin
          .from('knec_programme_module_rules')
          .select('programme_code,module_id,requirement_role,display_order')
          .eq('department_id', departmentId)
          .order('display_order', { ascending: true }),
      'KNEC programme rules',
    ),
    fetchAll<ExamSeriesRow>(
      () =>
        admin
          .from('knec_exam_series')
          .select('id,series_code,series_name,series_month,series_year,status,booking_opens_on,booking_closes_on,notes')
          .eq('department_id', departmentId)
          .order('series_year', { ascending: false })
          .order('series_name', { ascending: false }),
      'KNEC exam series',
    ),
  ]);

  const moduleCodeById = new Map(moduleRows.map((m) => [m.id, m.module_code]));
  const papersByModuleId = new Map<string, KnecPaperItem[]>();
  for (const p of paperRows) {
    const list = papersByModuleId.get(p.module_id) ?? [];
    list.push({
      id: p.id,
      moduleId: p.module_id,
      moduleCode: moduleCodeById.get(p.module_id) ?? '',
      paperCode: p.paper_code,
      paperNumber: p.paper_number,
      paperName: p.paper_name,
      paperType: p.paper_type,
      sortOrder: p.sort_order,
    });
    papersByModuleId.set(p.module_id, list);
  }

  const baseModuleMap = new Map<string, Omit<KnecModuleItem, 'requirementRole'>>();
  for (const m of moduleRows) {
    baseModuleMap.set(m.id, {
      id: m.id,
      courseFamily: m.course_family,
      moduleCode: m.module_code,
      moduleNumber: m.module_number,
      title: m.title,
      sequenceOrder: m.sequence_order,
      papers: papersByModuleId.get(m.id) ?? [],
    });
  }

  const modulesByProgCode = new Map<string, KnecModuleItem[]>();
  for (const r of ruleRows) {
    const base = baseModuleMap.get(r.module_id);
    if (!base) continue;
    const code = r.programme_code.trim().toUpperCase();
    const list = modulesByProgCode.get(code) ?? [];
    list.push({ ...base, requirementRole: r.requirement_role });
    modulesByProgCode.set(code, list);
  }

  const series: KnecExamSeriesItem[] = seriesRows.map((s) => ({
    id: s.id,
    seriesCode: s.series_code,
    seriesName: s.series_name,
    seriesMonth: s.series_month,
    seriesYear: s.series_year,
    status: s.status,
    bookingOpensOn: s.booking_opens_on,
    bookingClosesOn: s.booking_closes_on,
    notes: s.notes,
  }));

  return {
    allModules: Array.from(baseModuleMap.values()).map((m) => ({
      ...m,
      requirementRole: 'core' as const,
    })),
    moduleCodeById,
    modulesByProgCode,
    series,
  };
}

function hydrateBookings(
  bookingRows: BookingRow[],
  paperRows: BookingPaperRow[],
  seriesMap: Map<string, KnecExamSeriesItem>,
  moduleCodeById: Map<string, string>,
): KnecBookingRecord[] {
  const papersByBookingId = new Map<string, KnecBookingPaperRecord[]>();
  for (const p of paperRows) {
    const list = papersByBookingId.get(p.booking_id) ?? [];
    list.push({
      id: p.id,
      bookingId: p.booking_id,
      moduleId: p.module_id,
      moduleCode: moduleCodeById.get(p.module_id) ?? p.paper_code.split('/')[0] ?? '',
      paperId: p.paper_id,
      paperCode: p.paper_code,
      paperName: p.paper_name,
      isResit: p.is_resit,
      paperStatus: p.paper_status,
      grade: p.grade,
      remarks: p.remarks,
    });
    papersByBookingId.set(p.booking_id, list);
  }

  return bookingRows
    .map((b) => {
      const s = seriesMap.get(b.series_id);
      return {
        id: b.id,
        studentId: b.student_id,
        seriesId: b.series_id,
        seriesName: s?.seriesName ?? 'KNEC Series',
        seriesCode: s?.seriesCode ?? '',
        seriesYear: s?.seriesYear ?? 0,
        seriesMonth: s?.seriesMonth ?? '',
        seriesStatus: s?.status ?? 'planned',
        knecIndexNumber: b.knec_index_number,
        bookingType: b.booking_type,
        bookingStatus: b.booking_status,
        clearanceRef: b.clearance_ref,
        submittedAt: b.submitted_at,
        hodClearedAt: b.hod_cleared_at,
        notes: b.notes,
        papers: (papersByBookingId.get(b.id) ?? []).sort((a, z) =>
          a.paperCode.localeCompare(z.paperCode, 'en', { numeric: true }),
        ),
      };
    })
    .sort(compareKnecSeriesDesc);
}

function hydrateDetailSubmissions(
  rows: DetailSubmissionRow[],
  moduleById: Map<string, KnecModuleItem>,
  studentMetaById: Map<
    string,
    {
      fullName: string;
      admissionNumber: string;
      programmeCode: string;
      cohortName: string | null;
      knecIndexNumber: string | null;
      moduleStatusById: Map<string, KnecModuleStatus>;
    }
  >,
): StudentKnecDetailSubmission[] {
  return rows.map((row) => {
    const mod = moduleById.get(row.module_id);
    const stu = studentMetaById.get(row.student_id);
    return {
      id: row.id,
      studentId: row.student_id,
      studentName: stu?.fullName ?? 'Student',
      admissionNumber: stu?.admissionNumber ?? '',
      programmeCode: stu?.programmeCode ?? '',
      cohortName: stu?.cohortName ?? null,
      currentIndexNumber: stu?.knecIndexNumber ?? null,
      moduleId: row.module_id,
      moduleCode: mod?.moduleCode ?? '',
      moduleTitle: mod?.title ?? 'KNEC Module',
      modulePapers: mod?.papers ?? [],
      currentModuleStatus: stu?.moduleStatusById.get(row.module_id) ?? null,
      seriesId: row.series_id,
      seriesMonth: row.series_month,
      seriesYear: row.series_year,
      seriesName: `${row.series_month} ${row.series_year}`,
      knecIndexNumber: row.knec_index_number,
      sittingOutcome: row.sitting_outcome,
      failedPaperCodes: row.failed_paper_codes ?? [],
      studentNotes: row.student_notes,
      approvalStatus: row.approval_status,
      reviewNotes: row.review_notes,
      reviewedAt: row.reviewed_at,
      submittedAt: row.submitted_at,
    };
  });
}

export async function getStudentKnecPortalData(studentId: string): Promise<{
  departmentId: string;
  summary: StudentKnecSummary;
  series: KnecExamSeriesItem[];
  openSeries: KnecExamSeriesItem[];
  submissions: StudentKnecDetailSubmission[];
} | null> {
  const admin = createAdminClient() as unknown as SupabaseClient;

  const { data: stuRow, error: stuErr } = await admin
    .from('students')
    .select(`
      id,department_id,admission_number,full_name,lifecycle_status,academic_phase,knec_index_number,
      kcse_index_number,national_id_number,phone_number,birth_certificate_entry_number,
      programme:programmes(id,code,name),
      department:departments(id,name),
      current_cohort:cohorts!students_current_cohort_id_fkey(id,name),
      admission_cohort:cohorts!students_admission_cohort_id_fkey(id,name)
    `)
    .eq('id', studentId)
    .maybeSingle();

  if (stuErr || !stuRow) return null;

  const prog = one(stuRow.programme as Relation<{ id: string; code: string; name: string }>);
  const dept = one(stuRow.department as Relation<{ id: string; name: string }>);
  const currentCohort = one(stuRow.current_cohort as Relation<{ id: string; name: string }>);
  const admissionCohort = one(stuRow.admission_cohort as Relation<{ id: string; name: string }>);
  const departmentId = String(stuRow.department_id ?? dept?.id ?? '');
  if (!departmentId) return null;

  const { link, peerRow, sharedModuleIds } = await resolveUnifiedPeerForStudent(
    admin,
    departmentId,
    studentId,
  );
  const unifiedStudentIds = peerRow ? [studentId, peerRow.id] : [studentId];

  const [catalog, storedRows, bookingRows, bookingPaperRows, submissionRows] = await Promise.all([
    loadDepartmentKnecCatalog(admin, departmentId),
    fetchAll<StoredStatusRow>(
      () =>
        admin
          .from('student_knec_module_statuses')
          .select('student_id,module_id,status,completion_source,completed_series_id,knec_index_number,resit_paper_codes,notes,updated_at')
          .in('student_id', unifiedStudentIds)
          .order('module_id', { ascending: true }),
      'student KNEC statuses',
    ),
    fetchAll<BookingRow>(
      () =>
        admin
          .from('student_knec_bookings')
          .select('id,student_id,series_id,knec_index_number,booking_type,booking_status,clearance_ref,submitted_at,hod_cleared_at,notes,created_at')
          .in('student_id', unifiedStudentIds)
          .order('created_at', { ascending: false }),
      'student KNEC bookings',
    ),
    fetchAll<BookingPaperRow>(
      () =>
        admin
          .from('student_knec_booking_papers')
          .select('id,booking_id,student_id,series_id,module_id,paper_id,paper_code,paper_name,is_resit,paper_status,grade,remarks')
          .in('student_id', unifiedStudentIds)
          .order('paper_code', { ascending: true }),
      'student KNEC papers',
    ),
    fetchAll<DetailSubmissionRow>(
      () =>
        admin
          .from('student_knec_detail_submissions')
          .select('id,student_id,module_id,series_id,series_month,series_year,knec_index_number,sitting_outcome,failed_paper_codes,student_notes,approval_status,review_notes,reviewed_at,submitted_at')
          .in('student_id', unifiedStudentIds)
          .order('submitted_at', { ascending: false }),
      'student KNEC detail submissions',
    ),
  ]);

  const progCode = (prog?.code ?? '').trim().toUpperCase();
  const seriesMap = new Map(catalog.series.map((s) => [s.id, s]));
  const allUnifiedBookings = hydrateBookings(
    bookingRows,
    bookingPaperRows,
    seriesMap,
    catalog.moduleCodeById,
  );
  const primaryBookings = allUnifiedBookings.filter((b) => b.studentId === studentId);
  const peerBookings = peerRow
    ? allUnifiedBookings.filter((b) => b.studentId === peerRow.id)
    : [];
  const bookings = mergeUnifiedBookings(primaryBookings, peerBookings);
  const modulesForProg = catalog.modulesByProgCode.get(progCode) ?? [];

  const toStoredMeta = (row: StoredStatusRow): StoredStatusWithMeta => ({
    studentId: row.student_id,
    moduleId: row.module_id,
    status: row.status,
    completionSource: row.completion_source,
    completedSeriesName: row.completed_series_id
      ? seriesMap.get(row.completed_series_id)?.seriesName ?? null
      : null,
    resitPaperCodes: row.resit_paper_codes ?? [],
    notes: row.notes,
    updatedAt: row.updated_at ?? null,
  });

  const primaryStored = storedRows.filter((r) => r.student_id === studentId).map(toStoredMeta);
  const peerStored = peerRow
    ? storedRows.filter((r) => r.student_id === peerRow.id).map(toStoredMeta)
    : [];

  const storedInputs = mergeUnifiedStoredStatuses({
    primaryStatuses: primaryStored,
    peerStatuses: peerStored,
    peerAdmissionNumber: peerRow?.admission_number ?? null,
    sharedModuleIds,
  });

  const progress = deriveStudentKnecProgress({
    modules: modulesForProg,
    storedStatuses: storedInputs,
    bookings,
  });

  const effectiveIndex = mergeUnifiedKnecIndexNumber(
    stuRow.knec_index_number as string | null,
    peerRow?.knec_index_number,
    bookings,
  );
  const unifiedBiodata = mergeUnifiedBiodataFields(
    {
      kcseIndexNumber: stuRow.kcse_index_number as string | null,
      nationalIdNumber: stuRow.national_id_number as string | null,
      phoneNumber: stuRow.phone_number as string | null,
      birthCertificateEntryNumber: stuRow.birth_certificate_entry_number as string | null,
    },
    peerRow
      ? {
          kcseIndexNumber: peerRow.kcse_index_number,
          nationalIdNumber: peerRow.national_id_number,
          phoneNumber: peerRow.phone_number,
          birthCertificateEntryNumber: peerRow.birth_certificate_entry_number,
        }
      : null,
  );
  const missingProfileFields = getMissingKnecBiodataFields(unifiedBiodata);

  const peerProg = peerRow ? one(peerRow.programme) : null;
  const linkedTransitionRecord: LinkedKnecTransitionRecord | null =
    link && peerRow
      ? {
          studentId: peerRow.id,
          admissionNumber: peerRow.admission_number,
          programmeCode: (peerProg?.code ?? '').trim().toUpperCase(),
          fullName: peerRow.full_name,
          relationship: link.relationship,
        }
      : null;

  const summary: StudentKnecSummary = {
    studentId: String(stuRow.id),
    admissionNumber: String(stuRow.admission_number),
    fullName: String(stuRow.full_name),
    programmeId: prog?.id ?? null,
    programmeCode: progCode,
    programmeName: prog?.name ?? progCode,
    equivalentTrackLabel: canonicalKnecTrackLabel(progCode),
    departmentName: dept?.name ?? 'Human Nutrition and Dietetics',
    cohortName: currentCohort?.name ?? admissionCohort?.name ?? null,
    lifecycleStatus: String(stuRow.lifecycle_status ?? ''),
    academicPhase: String(stuRow.academic_phase ?? ''),
    knecIndexNumber: effectiveIndex,
    kcseIndexNumber: unifiedBiodata.kcseIndexNumber ?? null,
    nationalIdNumber: unifiedBiodata.nationalIdNumber ?? null,
    phoneNumber: unifiedBiodata.phoneNumber ?? null,
    birthCertificateEntryNumber: unifiedBiodata.birthCertificateEntryNumber ?? null,
    missingProfileFields,
    linkedTransitionRecord,
    supersededByTransitionStudentId:
      link?.relationship === 'transition_diploma' &&
      peerRow &&
      !['dropped_out', 'withdrawn', 'suspended'].includes(peerRow.lifecycle_status)
        ? peerRow.id
        : null,
    modules: progress.items,
    bookings,
    requiredCount: progress.requiredCount,
    completedCount: progress.completedCount,
    resitCount: progress.resitCount,
    bookedCount: progress.bookedCount,
    pendingCount: progress.pendingCount,
    completionPercent: progress.completionPercent,
    overallStatus: progress.overallStatus,
  };

  const moduleById = new Map(catalog.allModules.map((m) => [m.id, m]));
  const moduleStatusById = new Map(summary.modules.map((m) => [m.module.id, m.status]));
  const studentMetaMap = new Map<
    string,
    {
      fullName: string;
      admissionNumber: string;
      programmeCode: string;
      cohortName: string | null;
      knecIndexNumber: string | null;
      moduleStatusById: Map<string, KnecModuleStatus>;
    }
  >([
    [
      summary.studentId,
      {
        fullName: summary.fullName,
        admissionNumber: summary.admissionNumber,
        programmeCode: summary.programmeCode,
        cohortName: summary.cohortName,
        knecIndexNumber: summary.knecIndexNumber,
        moduleStatusById,
      },
    ],
  ]);
  if (peerRow && linkedTransitionRecord) {
    studentMetaMap.set(peerRow.id, {
      fullName: peerRow.full_name,
      admissionNumber: peerRow.admission_number,
      programmeCode: linkedTransitionRecord.programmeCode,
      cohortName: summary.cohortName,
      knecIndexNumber: summary.knecIndexNumber,
      moduleStatusById,
    });
  }
  const submissions = hydrateDetailSubmissions(submissionRows, moduleById, studentMetaMap);

  return {
    departmentId,
    summary,
    series: catalog.series,
    openSeries: catalog.series.filter((s) => s.status === 'booking_open'),
    submissions,
  };
}

export async function getKnecBookingFormContext(params: {
  studentId: string;
  bookingId?: string;
}): Promise<KnecBookingFormContext | null> {
  const portalData = await getStudentKnecPortalData(params.studentId);
  if (!portalData) return null;

  const activeBookings = portalData.summary.bookings.filter((b) => b.bookingStatus !== 'cancelled');
  const booking = params.bookingId
    ? activeBookings.find((b) => b.id === params.bookingId) ?? null
    : activeBookings.find((b) => b.bookingType !== 'historical') ?? null;

  if (!booking) return null;

  const moduleMetaMap = new Map(
    portalData.summary.modules.map((m) => [m.module.id, { code: m.module.moduleCode, title: m.module.title, order: m.module.sequenceOrder }]),
  );

  const grouped = new Map<
    string,
    {
      moduleCode: string;
      moduleTitle: string;
      order: number;
      papers: Array<{
        paperCode: string;
        paperName: string;
        isResit: boolean;
        paperStatus: KnecPaperResultStatus;
      }>;
    }
  >();

  for (const paper of booking.papers) {
    if (paper.paperStatus === 'cancelled') continue;
    const meta = moduleMetaMap.get(paper.moduleId);
    const modCode = meta?.code ?? paper.moduleCode;
    const entry = grouped.get(modCode) ?? {
      moduleCode: modCode,
      moduleTitle: meta?.title ?? `Module ${modCode}`,
      order: meta?.order ?? 99,
      papers: [],
    };
    entry.papers.push({
      paperCode: paper.paperCode,
      paperName: paper.paperName,
      isResit: paper.isResit,
      paperStatus: paper.paperStatus,
    });
    grouped.set(modCode, entry);
  }

  return {
    student: {
      id: portalData.summary.studentId,
      fullName: portalData.summary.fullName,
      admissionNumber: portalData.summary.admissionNumber,
      programmeCode: portalData.summary.programmeCode,
      programmeName: portalData.summary.programmeName,
      equivalentTrackLabel: portalData.summary.equivalentTrackLabel,
      departmentName: portalData.summary.departmentName,
      cohortName: portalData.summary.cohortName,
      knecIndexNumber: booking.knecIndexNumber ?? portalData.summary.knecIndexNumber,
    },
    booking,
    modulesSummary: Array.from(grouped.values()).sort((a, b) => a.order - b.order),
  };
}

export interface HodKnecDashboardData {
  departmentId: string;
  departmentName: string;
  series: KnecExamSeriesItem[];
  modules: KnecModuleItem[];
  students: StudentKnecSummary[];
  submissions: StudentKnecDetailSubmission[];
}

export async function getHodKnecDashboardData(): Promise<HodKnecDashboardData | null> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return null;
  const admin = createAdminClient() as unknown as SupabaseClient;
  const departmentId = profile.activeDepartmentId;

  const [catalog, studentRows, storedRows, bookingRows, bookingPaperRows, submissionRows] = await Promise.all([
    loadDepartmentKnecCatalog(admin, departmentId),
    fetchDepartmentStudentsForKnec(admin, departmentId),
    fetchAll<StoredStatusRow>(
      () =>
        admin
          .from('student_knec_module_statuses')
          .select('student_id,module_id,status,completion_source,completed_series_id,knec_index_number,resit_paper_codes,notes,updated_at')
          .eq('department_id', departmentId)
          .order('student_id', { ascending: true }),
      'department KNEC statuses',
    ),
    fetchAll<BookingRow>(
      () =>
        admin
          .from('student_knec_bookings')
          .select('id,student_id,series_id,knec_index_number,booking_type,booking_status,clearance_ref,submitted_at,hod_cleared_at,notes,created_at')
          .eq('department_id', departmentId)
          .order('created_at', { ascending: false }),
      'department KNEC bookings',
    ),
    fetchAll<BookingPaperRow>(
      () =>
        admin
          .from('student_knec_booking_papers')
          .select('id,booking_id,student_id,series_id,module_id,paper_id,paper_code,paper_name,is_resit,paper_status,grade,remarks')
          .eq('department_id', departmentId)
          .order('paper_code', { ascending: true }),
      'department KNEC booking papers',
    ),
    fetchAll<DetailSubmissionRow>(
      () =>
        admin
          .from('student_knec_detail_submissions')
          .select('id,student_id,module_id,series_id,series_month,series_year,knec_index_number,sitting_outcome,failed_paper_codes,student_notes,approval_status,review_notes,reviewed_at,submitted_at')
          .eq('department_id', departmentId)
          .order('submitted_at', { ascending: false }),
      'department KNEC detail submissions',
    ),
  ]);

  const seriesMap = new Map(catalog.series.map((s) => [s.id, s]));
  const allBookings = hydrateBookings(bookingRows, bookingPaperRows, seriesMap, catalog.moduleCodeById);

  const bookingsByStudent = new Map<string, KnecBookingRecord[]>();
  for (const b of allBookings) {
    bookingsByStudent.set(b.studentId, [...(bookingsByStudent.get(b.studentId) ?? []), b]);
  }

  const statusesByStudent = new Map<string, StoredStatusWithMeta[]>();
  for (const s of storedRows) {
    const list = statusesByStudent.get(s.student_id) ?? [];
    list.push({
      studentId: s.student_id,
      moduleId: s.module_id,
      status: s.status,
      completionSource: s.completion_source,
      completedSeriesName: s.completed_series_id ? seriesMap.get(s.completed_series_id)?.seriesName ?? null : null,
      resitPaperCodes: s.resit_paper_codes ?? [],
      notes: s.notes,
      updatedAt: s.updated_at ?? null,
    });
    statusesByStudent.set(s.student_id, list);
  }

  const studentRowById = new Map(studentRows.map((r) => [r.id, r]));
  const transitionGroups = buildUnifiedTransitionGroups(toTransitionMatchInputs(studentRows));
  const sharedModuleIds = new Set(
    catalog.allModules
      .filter((m) => isSharedTransitionModuleCode(m.moduleCode))
      .map((m) => m.id),
  );

  const students: StudentKnecSummary[] = studentRows.map((row) => {
    const prog = one(row.programme);
    const currentCohort = one(row.current_cohort);
    const admissionCohort = one(row.admission_cohort);
    const progCode = (prog?.code ?? '').trim().toUpperCase();
    const stuModules = catalog.modulesByProgCode.get(progCode) ?? [];

    const link = transitionGroups.peerByStudentId.get(row.id) ?? null;
    const peerRow = link ? studentRowById.get(link.peerId) ?? null : null;

    const primaryBookings = bookingsByStudent.get(row.id) ?? [];
    const peerBookings = peerRow ? bookingsByStudent.get(peerRow.id) ?? [] : [];
    const unifiedBookings = peerRow
      ? mergeUnifiedBookings(primaryBookings, peerBookings)
      : primaryBookings;

    const primaryStored = statusesByStudent.get(row.id) ?? [];
    const peerStored = peerRow ? statusesByStudent.get(peerRow.id) ?? [] : [];
    const storedStatuses: StoredModuleStatusInput[] = peerRow
      ? mergeUnifiedStoredStatuses({
          primaryStatuses: primaryStored,
          peerStatuses: peerStored,
          peerAdmissionNumber: peerRow.admission_number,
          sharedModuleIds,
        })
      : primaryStored;

    const progress = deriveStudentKnecProgress({
      modules: stuModules,
      storedStatuses,
      bookings: unifiedBookings,
    });

    const effectiveIndex = mergeUnifiedKnecIndexNumber(
      row.knec_index_number,
      peerRow?.knec_index_number,
      unifiedBookings,
    );
    const unifiedBiodata = mergeUnifiedBiodataFields(
      {
        kcseIndexNumber: row.kcse_index_number,
        nationalIdNumber: row.national_id_number,
        phoneNumber: row.phone_number,
        birthCertificateEntryNumber: row.birth_certificate_entry_number,
      },
      peerRow
        ? {
            kcseIndexNumber: peerRow.kcse_index_number,
            nationalIdNumber: peerRow.national_id_number,
            phoneNumber: peerRow.phone_number,
            birthCertificateEntryNumber: peerRow.birth_certificate_entry_number,
          }
        : null,
    );
    const missingProfileFields = getMissingKnecBiodataFields(unifiedBiodata);

    const peerProg = peerRow ? one(peerRow.programme) : null;
    const linkedTransitionRecord: LinkedKnecTransitionRecord | null =
      link && peerRow
        ? {
            studentId: peerRow.id,
            admissionNumber: peerRow.admission_number,
            programmeCode: (peerProg?.code ?? '').trim().toUpperCase(),
            fullName: peerRow.full_name,
            relationship: link.relationship,
          }
        : null;

    return {
      studentId: row.id,
      admissionNumber: row.admission_number,
      fullName: row.full_name,
      programmeId: prog?.id ?? null,
      programmeCode: progCode,
      programmeName: prog?.name ?? progCode,
      equivalentTrackLabel: canonicalKnecTrackLabel(progCode),
      departmentName: profile.departmentName,
      cohortName: currentCohort?.name ?? admissionCohort?.name ?? null,
      cohortIntakeDate: currentCohort?.intake_date ?? admissionCohort?.intake_date ?? null,
      cohortPeriodNumber:
        currentCohort?.current_academic_period_number ??
        admissionCohort?.current_academic_period_number ??
        null,
      lifecycleStatus: row.lifecycle_status,
      academicPhase: row.academic_phase,
      knecIndexNumber: effectiveIndex,
      kcseIndexNumber: unifiedBiodata.kcseIndexNumber ?? null,
      nationalIdNumber: unifiedBiodata.nationalIdNumber ?? null,
      phoneNumber: unifiedBiodata.phoneNumber ?? null,
      birthCertificateEntryNumber: unifiedBiodata.birthCertificateEntryNumber ?? null,
      missingProfileFields,
      linkedTransitionRecord,
      supersededByTransitionStudentId:
        link?.relationship === 'transition_diploma' &&
        peerRow &&
        !['dropped_out', 'withdrawn', 'suspended'].includes(peerRow.lifecycle_status)
          ? peerRow.id
          : null,
      modules: progress.items,
      bookings: unifiedBookings,
      requiredCount: progress.requiredCount,
      completedCount: progress.completedCount,
      resitCount: progress.resitCount,
      bookedCount: progress.bookedCount,
      pendingCount: progress.pendingCount,
      completionPercent: progress.completionPercent,
      overallStatus: progress.overallStatus,
    };
  });

  const moduleById = new Map(catalog.allModules.map((m) => [m.id, m]));
  const studentMetaById = new Map(
    students.map((s) => [
      s.studentId,
      {
        fullName: s.fullName,
        admissionNumber: s.admissionNumber,
        programmeCode: s.programmeCode,
        cohortName: s.cohortName,
        knecIndexNumber: s.knecIndexNumber,
        moduleStatusById: new Map(s.modules.map((m) => [m.module.id, m.status])),
      },
    ]),
  );
  const submissions = hydrateDetailSubmissions(submissionRows, moduleById, studentMetaById);

  return {
    departmentId,
    departmentName: profile.departmentName,
    series: catalog.series,
    modules: catalog.allModules,
    students,
    submissions,
  };
}
