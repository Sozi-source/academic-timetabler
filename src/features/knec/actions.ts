'use server';

import { revalidatePath } from 'next/cache';
import type { SupabaseClient } from '@supabase/supabase-js';
import { z } from 'zod';

import { requireHodAccess } from '@/features/auth/authorization';
import { createAdminClient } from '@/lib/supabase/admin';

import { normalizeKnecSeriesCode } from './domain';
import { applyHistoricalKnecProgressImport, parseHistoricalKnecProgressWorkbook } from './historical-import';
import {
  applyBulkKnecIndexNumbers,
  parseKnecIndexImportDocument,
} from './index-import';
import {
  computeApprovedSubmissionEffects,
  type KnecSittingMonth,
  studentKnecDetailSubmissionSchema,
} from './submissions';
import { syncSharedTransitionUpdatesToPeer } from './transition-sync';
import type {
  KnecBookingStatus,
  KnecExamSeriesStatus,
  KnecModuleStatus,
  KnecPaperItem,
  KnecPaperResultStatus,
  KnecSittingOutcome,
} from './types';

export interface HodKnecActionState {
  status: 'idle' | 'success' | 'error';
  message: string | null;
}

const createSeriesSchema = z.object({
  seriesMonth: z.string().trim().min(3, 'Enter exam series month (e.g. March, July, November).').max(30),
  seriesYear: z.coerce.number().int().min(2020).max(2050),
  status: z.enum(['planned', 'booking_open', 'booking_closed', 'in_progress', 'results_released', 'archived']),
  bookingOpensOn: z.string().trim().optional().transform((v) => v || null),
  bookingClosesOn: z.string().trim().optional().transform((v) => v || null),
  notes: z.string().trim().max(300).optional().transform((v) => v || null),
});

export async function createKnecExamSeriesAction(formData: FormData): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const parsed = createSeriesSchema.safeParse({
    seriesMonth: formData.get('seriesMonth'),
    seriesYear: formData.get('seriesYear'),
    status: formData.get('status') ?? 'booking_open',
    bookingOpensOn: formData.get('bookingOpensOn') ?? undefined,
    bookingClosesOn: formData.get('bookingClosesOn') ?? undefined,
    notes: formData.get('notes') ?? undefined,
  });

  if (!parsed.success) {
    return { status: 'error', message: parsed.error.issues[0]?.message ?? 'Invalid series details.' };
  }

  const { seriesMonth, seriesYear, status, bookingOpensOn, bookingClosesOn, notes } = parsed.data;
  const seriesCode = normalizeKnecSeriesCode(seriesMonth, seriesYear);
  const seriesName = `${seriesMonth} ${seriesYear}`;
  const admin = createAdminClient() as unknown as SupabaseClient;

  const { error } = await admin.from('knec_exam_series').upsert(
    {
      department_id: profile.activeDepartmentId,
      series_code: seriesCode,
      series_name: seriesName,
      series_month: seriesMonth,
      series_year: seriesYear,
      status,
      booking_opens_on: bookingOpensOn,
      booking_closes_on: bookingClosesOn,
      notes,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'department_id,series_year,series_month' },
  );

  if (error) {
    return { status: 'error', message: `Unable to save KNEC series: ${error.message}` };
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return { status: 'success', message: `${seriesName} saved (${status.replace('_', ' ')}).` };
}

export async function updateKnecExamSeriesStatusAction(params: {
  seriesId: string;
  status: KnecExamSeriesStatus;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const admin = createAdminClient() as unknown as SupabaseClient;
  const { error } = await admin
    .from('knec_exam_series')
    .update({ status: params.status, updated_at: new Date().toISOString() })
    .eq('id', params.seriesId)
    .eq('department_id', profile.activeDepartmentId);

  if (error) {
    return { status: 'error', message: `Failed updating series status: ${error.message}` };
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return { status: 'success', message: 'Exam series status updated.' };
}

export async function updateStudentKnecDetailsAction(params: {
  studentId: string;
  knecIndexNumber: string | null;
  moduleUpdates: Array<{
    moduleId: string;
    status: KnecModuleStatus;
    resitPaperCodes?: string[];
    notes?: string | null;
  }>;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const admin = createAdminClient() as unknown as SupabaseClient;
  const trimmedIndex = params.knecIndexNumber?.trim() || null;

  const { error: stuErr } = await admin
    .from('students')
    .update({ knec_index_number: trimmedIndex })
    .eq('id', params.studentId)
    .eq('department_id', profile.activeDepartmentId);

  if (stuErr) {
    return { status: 'error', message: `Failed updating student KNEC index: ${stuErr.message}` };
  }

  if (params.moduleUpdates.length > 0) {
    const payload = params.moduleUpdates.map((item) => ({
      student_id: params.studentId,
      module_id: item.moduleId,
      department_id: profile.activeDepartmentId,
      status: item.status,
      completion_source: 'manual_override',
      knec_index_number: trimmedIndex,
      resit_paper_codes: item.status === 'resit' ? (item.resitPaperCodes ?? []) : [],
      notes: item.notes ?? null,
      updated_by: profile.id,
      updated_at: new Date().toISOString(),
    }));

    const { error: modErr } = await admin
      .from('student_knec_module_statuses')
      .upsert(payload, { onConflict: 'student_id,module_id' });

    if (modErr) {
      return { status: 'error', message: `Failed updating module statuses: ${modErr.message}` };
    }
  }

  await syncSharedTransitionUpdatesToPeer({
    admin,
    departmentId: profile.activeDepartmentId,
    studentId: params.studentId,
    knecIndexNumber: trimmedIndex,
    syncKnecIndex: trimmedIndex !== null,
    moduleUpdates: params.moduleUpdates.map((item) => ({
      moduleId: item.moduleId,
      status: item.status,
      completionSource: 'manual_override',
      resitPaperCodes: item.resitPaperCodes ?? [],
      notes: item.notes ?? null,
      updatedBy: profile.id,
    })),
  });

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return { status: 'success', message: 'Student KNEC details and module progression updated.' };
}

export async function updateKnecBookingStatusAction(params: {
  bookingId: string;
  bookingStatus: KnecBookingStatus;
  knecIndexNumber?: string | null;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const admin = createAdminClient() as unknown as SupabaseClient;
  const trimmedIndex = params.knecIndexNumber?.trim() || null;

  const updatePayload: Record<string, unknown> = {
    booking_status: params.bookingStatus,
    updated_at: new Date().toISOString(),
  };
  if (trimmedIndex !== null) updatePayload.knec_index_number = trimmedIndex;
  if (params.bookingStatus === 'hod_cleared' || params.bookingStatus === 'registered_knec') {
    updatePayload.hod_cleared_at = new Date().toISOString();
    updatePayload.hod_cleared_by = profile.id;
  }

  const { data: booking, error } = await admin
    .from('student_knec_bookings')
    .update(updatePayload)
    .eq('id', params.bookingId)
    .eq('department_id', profile.activeDepartmentId)
    .select('id, student_id')
    .maybeSingle();

  if (error || !booking) {
    return { status: 'error', message: `Unable to update booking: ${error?.message ?? 'Not found'}` };
  }

  if (trimmedIndex) {
    await admin
      .from('students')
      .update({ knec_index_number: trimmedIndex })
      .eq('id', booking.student_id)
      .eq('department_id', profile.activeDepartmentId);

    await syncSharedTransitionUpdatesToPeer({
      admin,
      departmentId: profile.activeDepartmentId,
      studentId: String(booking.student_id),
      knecIndexNumber: trimmedIndex,
      syncKnecIndex: true,
    });
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return { status: 'success', message: 'Booking status updated.' };
}

export async function recordKnecBookingPaperResultsAction(params: {
  bookingId: string;
  papers: Array<{
    paperRecordId: string;
    paperStatus: KnecPaperResultStatus;
    grade?: string | null;
  }>;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const admin = createAdminClient() as unknown as SupabaseClient;
  const departmentId = profile.activeDepartmentId;

  const { data: booking } = await admin
    .from('student_knec_bookings')
    .select('id, student_id, series_id, knec_index_number')
    .eq('id', params.bookingId)
    .eq('department_id', departmentId)
    .maybeSingle();

  if (!booking) return { status: 'error', message: 'Booking record not found.' };

  for (const p of params.papers) {
    const { error } = await admin
      .from('student_knec_booking_papers')
      .update({
        paper_status: p.paperStatus,
        grade: p.grade?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', p.paperRecordId)
      .eq('booking_id', booking.id);

    if (error) {
      return { status: 'error', message: `Failed saving paper result: ${error.message}` };
    }
  }

  // Re-evaluate affected modules for this booking & series
  const [{ data: bookingPapers }, { data: allModPapers }] = await Promise.all([
    admin
      .from('student_knec_booking_papers')
      .select('module_id, paper_code, paper_status')
      .eq('booking_id', booking.id),
    admin
      .from('knec_papers')
      .select('module_id, paper_code')
      .eq('department_id', departmentId)
      .eq('is_active', true),
  ]);

  const byMod = new Map<string, Array<{ paper_code: string; paper_status: string }>>();
  for (const bp of bookingPapers ?? []) {
    byMod.set(bp.module_id, [...(byMod.get(bp.module_id) ?? []), bp]);
  }
  const catalogCodesByMod = new Map<string, string[]>();
  for (const cp of allModPapers ?? []) {
    catalogCodesByMod.set(cp.module_id, [...(catalogCodesByMod.get(cp.module_id) ?? []), cp.paper_code]);
  }

  const allCompletedOrRecorded = (bookingPapers ?? []).every((bp) =>
    ['passed', 'referred', 'absent', 'cancelled'].includes(bp.paper_status),
  );

  const syncedModuleUpdates: Array<{
    moduleId: string;
    status: KnecModuleStatus;
    completionSource: 'booking_results';
    completedSeriesId?: string | null;
    resitPaperCodes: string[];
    updatedBy: string;
  }> = [];

  for (const [moduleId, items] of byMod) {
    const failed = items
      .filter((i) => i.paper_status === 'referred' || i.paper_status === 'absent')
      .map((i) => i.paper_code);
    const passedSet = new Set(items.filter((i) => i.paper_status === 'passed').map((i) => i.paper_code));
    const expectedCodes = catalogCodesByMod.get(moduleId) ?? items.map((i) => i.paper_code);

    if (failed.length > 0) {
      await admin.from('student_knec_module_statuses').upsert(
        {
          student_id: booking.student_id,
          module_id: moduleId,
          department_id: departmentId,
          status: 'resit',
          completion_source: 'booking_results',
          resit_paper_codes: failed,
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,module_id' },
      );
      syncedModuleUpdates.push({
        moduleId,
        status: 'resit',
        completionSource: 'booking_results',
        resitPaperCodes: failed,
        updatedBy: profile.id,
      });
    } else if (expectedCodes.every((code) => passedSet.has(code)) || (items.length > 0 && items.every((i) => i.paper_status === 'passed'))) {
      await admin.from('student_knec_module_statuses').upsert(
        {
          student_id: booking.student_id,
          module_id: moduleId,
          department_id: departmentId,
          status: 'completed',
          completion_source: 'booking_results',
          completed_series_id: booking.series_id,
          resit_paper_codes: [],
          updated_by: profile.id,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'student_id,module_id' },
      );
      syncedModuleUpdates.push({
        moduleId,
        status: 'completed',
        completionSource: 'booking_results',
        completedSeriesId: booking.series_id,
        resitPaperCodes: [],
        updatedBy: profile.id,
      });
    }
  }

  if (syncedModuleUpdates.length > 0) {
    await syncSharedTransitionUpdatesToPeer({
      admin,
      departmentId,
      studentId: String(booking.student_id),
      moduleUpdates: syncedModuleUpdates,
    });
  }

  if (allCompletedOrRecorded) {
    await admin
      .from('student_knec_bookings')
      .update({ booking_status: 'results_recorded', updated_at: new Date().toISOString() })
      .eq('id', booking.id);
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return { status: 'success', message: 'KNEC paper results saved and module progress updated.' };
}

export async function importHistoricalKnecExcelAction(
  _prevState: HodKnecActionState,
  formData: FormData,
): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return { status: 'error', message: 'Upload an .xlsx KNEC Progress workbook first.' };
  }

  try {
    const buffer = await file.arrayBuffer();
    const rows = await parseHistoricalKnecProgressWorkbook(buffer);
    if (rows.length === 0) {
      return { status: 'error', message: 'No student rows were found in the uploaded spreadsheet.' };
    }

    const admin = createAdminClient() as unknown as SupabaseClient;
    const summary = await applyHistoricalKnecProgressImport({
      admin,
      departmentId: profile.activeDepartmentId,
      rows,
      initializeOmittedCompletedStudents: formData.get('initializeOmittedCompleted') === 'true',
      actorId: profile.id,
    });

    revalidatePath('/assessment/knec');
    revalidatePath('/student/knec');

    return {
      status: 'success',
      message: `Imported ${summary.matchedStudents}/${summary.totalRows} students (${summary.moduleStatusRecordsUpserted} module statuses, ${summary.nov2026BookingsUpserted} Nov 2026 bookings, ${summary.nov2026PaperRecordsUpserted} papers).${
        summary.unmatchedAdmissionNumbers.length > 0
          ? ` Unmatched: ${summary.unmatchedAdmissionNumbers.slice(0, 5).join(', ')}`
          : ''
      }`,
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Unable to import KNEC progress workbook.',
    };
  }
}

const batchIndexEntrySchema = z.object({
  admissionNumber: z.string().trim().min(2).max(60),
  knecIndexNumber: z.string().trim().min(3, 'KNEC index number is too short.').max(40),
});

export async function batchUpdateSeriesKnecIndexNumbersAction(input: {
  seriesId?: string | null;
  markBookingsRegistered?: boolean;
  entries: Array<{ admissionNumber: string; knecIndexNumber: string }>;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const cleaned = input.entries
    .map((entry) => ({
      admissionNumber: entry.admissionNumber.trim(),
      knecIndexNumber: entry.knecIndexNumber.trim(),
    }))
    .filter((entry) => entry.admissionNumber.length > 0 && entry.knecIndexNumber.length > 0);

  if (cleaned.length === 0) {
    return { status: 'error', message: 'Enter at least one KNEC index number before saving.' };
  }

  const parsed = z.array(batchIndexEntrySchema).safeParse(cleaned);
  if (!parsed.success) {
    return {
      status: 'error',
      message: parsed.error.issues[0]?.message ?? 'Invalid KNEC index entry values.',
    };
  }

  const admin = createAdminClient() as unknown as SupabaseClient;
  const summary = await applyBulkKnecIndexNumbers({
    admin,
    departmentId: profile.activeDepartmentId,
    entries: parsed.data,
    seriesId: input.seriesId && input.seriesId !== 'all' ? input.seriesId : null,
    markBookingsRegistered: Boolean(input.markBookingsRegistered),
    actorId: profile.id,
  });

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');

  return {
    status: 'success',
    message: `Updated KNEC index numbers for ${summary.matchedStudents} student(s) (${summary.updatedBookings} booking record(s) synced).${
      summary.unmatchedAdmissionNumbers.length > 0
        ? ` Unmatched: ${summary.unmatchedAdmissionNumbers.slice(0, 5).join(', ')}`
        : ''
    }`,
  };
}

export async function importBulkKnecIndexNumbersAction(
  _prevState: HodKnecActionState,
  formData: FormData,
): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const file = formData.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return {
      status: 'error',
      message:
        'Select the KNEC e-Registration PDF or an .xlsx / .csv file containing INDEX NUMBER and FULL NAME (or Admission No.).',
    };
  }

  const seriesIdRaw = String(formData.get('seriesId') ?? '').trim();
  let seriesId = seriesIdRaw && seriesIdRaw !== 'all' ? seriesIdRaw : null;
  const markBookingsRegistered = formData.get('markBookingsRegistered') === 'true';

  try {
    const admin = createAdminClient() as unknown as SupabaseClient;
    const { data: modFamilies } = await admin
      .from('knec_modules')
      .select('course_family')
      .eq('department_id', profile.activeDepartmentId);
    const allowedCourseFamilies = Array.from(
      new Set((modFamilies ?? []).map((m) => String(m.course_family ?? '').trim()).filter(Boolean)),
    );

    const buffer = await file.arrayBuffer();
    const parsedDoc = await parseKnecIndexImportDocument(buffer, file.name, {
      allowedCourseFamilies:
        allowedCourseFamilies.length > 0 ? allowedCourseFamilies : undefined,
    });
    if (parsedDoc.entries.length === 0) {
      return {
        status: 'error',
        message:
          parsedDoc.skippedOtherCourseRows > 0
            ? `Found ${parsedDoc.skippedOtherCourseRows} rows, none matching department KNEC courses (${allowedCourseFamilies.join(', ')}).`
            : 'No valid rows found. Upload the KNEC portal PDF ("INDEX NUMBER, GENDER, FULL NAME, COURSE") or an Excel/CSV with Admission No. and KNEC Index Number.',
      };
    }

    let autoSeriesLabel: string | null = null;
    if (!seriesId && parsedDoc.examSeriesYear && parsedDoc.examSeriesMonth) {
      const { data: matchedSeries } = await admin
        .from('knec_exam_series')
        .select('id, series_name')
        .eq('department_id', profile.activeDepartmentId)
        .eq('series_year', parsedDoc.examSeriesYear)
        .ilike('series_month', parsedDoc.examSeriesMonth)
        .maybeSingle();
      if (matchedSeries?.id) {
        seriesId = String(matchedSeries.id);
        autoSeriesLabel = String(matchedSeries.series_name);
      }
    }

    if (!seriesId && parsedDoc.format === 'knec_portal_report') {
      return {
        status: 'error',
        message:
          'Select the target Exam Series before uploading Student Name or KNEC Portal files so only candidates who initiated a booking in that series are matched.',
      };
    }

    const summary = await applyBulkKnecIndexNumbers({
      admin,
      departmentId: profile.activeDepartmentId,
      entries: parsedDoc.entries,
      seriesId,
      onlyBookedCandidates: true,
      markBookingsRegistered,
      actorId: profile.id,
    });

    revalidatePath('/assessment/knec');
    revalidatePath('/student/knec');

    const extraNotes: string[] = [];
    if (autoSeriesLabel) {
      extraNotes.push(`Detected series: ${autoSeriesLabel}`);
    }
    if (parsedDoc.skippedOtherCourseRows > 0) {
      extraNotes.push(`${parsedDoc.skippedOtherCourseRows} other-department row(s) skipped`);
    }
    if (summary.ambiguousCandidates.length > 0) {
      extraNotes.push(
        `Ambiguous duplicate names skipped (${summary.ambiguousCandidates.length}): ${summary.ambiguousCandidates.slice(0, 5).join(', ')}`,
      );
    }
    if (summary.unmatchedAdmissionNumbers.length > 0) {
      extraNotes.push(
        `Not booked / unmatched in series (${summary.unmatchedAdmissionNumbers.length}): ${summary.unmatchedAdmissionNumbers.slice(0, 6).join(', ')}`,
      );
    }

    return {
      status: 'success',
      message: `Applied KNEC index numbers for ${summary.matchedStudents}/${summary.totalRows} candidates (${summary.updatedBookings} booking record(s) synced).${
        extraNotes.length > 0 ? ` ${extraNotes.join(' · ')}.` : ''
      }`,
    };
  } catch (error) {
    return {
      status: 'error',
      message: error instanceof Error ? error.message : 'Unable to parse uploaded KNEC index report.',
    };
  }
}

export async function generateAnnualKnecSeriesAction(input: {
  year: number;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const yearParsed = z.coerce.number().int().min(2020).max(2050).safeParse(input.year);
  if (!yearParsed.success) {
    return { status: 'error', message: 'Enter a valid year between 2020 and 2050.' };
  }

  const year = yearParsed.data;
  const admin = createAdminClient() as unknown as SupabaseClient;
  const months = ['March', 'July', 'November'] as const;

  const { data: existingRows, error: fetchError } = await admin
    .from('knec_exam_series')
    .select('series_month')
    .eq('department_id', profile.activeDepartmentId)
    .eq('series_year', year);

  if (fetchError) {
    return { status: 'error', message: `Unable to check series: ${fetchError.message}` };
  }

  const existingMonths = new Set((existingRows ?? []).map((r) => String(r.series_month)));
  const missing = months.filter((m) => !existingMonths.has(m));

  if (missing.length === 0) {
    return { status: 'success', message: `March, July, and November ${year} already exist.` };
  }

  const { error: insertError } = await admin.from('knec_exam_series').insert(
    missing.map((month) => ({
      department_id: profile.activeDepartmentId,
      series_code: normalizeKnecSeriesCode(month, year),
      series_name: `${month} ${year}`,
      series_month: month,
      series_year: year,
      status: 'planned',
    })),
  );

  if (insertError) {
    return { status: 'error', message: `Unable to generate series: ${insertError.message}` };
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');

  return {
    status: 'success',
    message: `Created ${missing.map((m) => `${m} ${year}`).join(', ')}.`,
  };
}

export async function reviewStudentKnecSubmissionAction(params: {
  submissionId: string;
  decision: 'approve' | 'reject';
  seriesMonth?: KnecSittingMonth;
  seriesYear?: number;
  knecIndexNumber?: string;
  sittingOutcome?: KnecSittingOutcome;
  failedPaperCodes?: string[];
  reviewNotes?: string | null;
}): Promise<HodKnecActionState> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) return { status: 'error', message: 'No active department selected.' };

  const departmentId = profile.activeDepartmentId;
  const admin = createAdminClient() as unknown as SupabaseClient;

  const { data: submission, error: subErr } = await admin
    .from('student_knec_detail_submissions')
    .select('*')
    .eq('id', params.submissionId)
    .eq('department_id', departmentId)
    .maybeSingle();

  if (subErr || !submission) {
    return { status: 'error', message: 'Student KNEC submission record not found.' };
  }

  if (submission.approval_status !== 'pending') {
    return { status: 'error', message: 'This submission has already been reviewed.' };
  }

  const nowIso = new Date().toISOString();
  const trimmedReviewNotes = params.reviewNotes?.trim() || null;

  if (params.decision === 'reject') {
    const { error: rejErr } = await admin
      .from('student_knec_detail_submissions')
      .update({
        approval_status: 'rejected',
        review_notes: trimmedReviewNotes ?? 'Rejected by HOD — verify details and resubmit.',
        reviewed_by: profile.id,
        reviewed_at: nowIso,
        updated_at: nowIso,
      })
      .eq('id', submission.id)
      .eq('department_id', departmentId);

    if (rejErr) {
      return { status: 'error', message: `Failed rejecting submission: ${rejErr.message}` };
    }

    revalidatePath('/assessment/knec');
    revalidatePath('/student/knec');
    return { status: 'success', message: 'Student KNEC submission rejected.' };
  }

  // Approve flow: validate verified values (allowing HOD adjustments before approval)
  const verifiedParsed = studentKnecDetailSubmissionSchema.safeParse({
    moduleId: String(submission.module_id),
    seriesMonth: params.seriesMonth ?? submission.series_month,
    seriesYear: params.seriesYear ?? submission.series_year,
    knecIndexNumber: params.knecIndexNumber ?? submission.knec_index_number,
    sittingOutcome: params.sittingOutcome ?? submission.sitting_outcome,
    failedPaperCodes:
      params.failedPaperCodes ?? (submission.failed_paper_codes as string[] | null) ?? [],
    studentNotes: submission.student_notes ?? undefined,
  });

  if (!verifiedParsed.success) {
    return {
      status: 'error',
      message: verifiedParsed.error.issues[0]?.message ?? 'Invalid KNEC submission values.',
    };
  }

  const {
    moduleId,
    seriesMonth,
    seriesYear,
    knecIndexNumber,
    sittingOutcome,
    failedPaperCodes,
  } = verifiedParsed.data;

  const [{ data: paperRows }, { data: stuRow }] = await Promise.all([
    admin
      .from('knec_papers')
      .select('id,module_id,paper_code,paper_number,paper_name,paper_type,sort_order')
      .eq('module_id', moduleId)
      .eq('department_id', departmentId)
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    admin
      .from('students')
      .select('id,admission_number')
      .eq('id', submission.student_id)
      .eq('department_id', departmentId)
      .maybeSingle(),
  ]);

  if (!stuRow) {
    return { status: 'error', message: 'Student record not found in active department.' };
  }

  const modulePapers: KnecPaperItem[] = (paperRows ?? []).map((p) => ({
    id: String(p.id),
    moduleId: String(p.module_id),
    moduleCode: '',
    paperCode: String(p.paper_code),
    paperNumber: String(p.paper_number),
    paperName: String(p.paper_name),
    paperType: p.paper_type as KnecPaperItem['paperType'],
    sortOrder: Number(p.sort_order ?? 1),
  }));

  const effects = computeApprovedSubmissionEffects({
    modulePapers,
    sittingOutcome,
    failedPaperCodes,
  });

  if (sittingOutcome === 'referred' && effects.resitPaperCodes.length === 0) {
    return {
      status: 'error',
      message: 'Select at least one valid referred/failed paper for this module.',
    };
  }

  // 1. Ensure KNEC exam series exists for (departmentId, seriesYear, seriesMonth)
  let seriesId: string | null = null;
  const { data: existingSeries } = await admin
    .from('knec_exam_series')
    .select('id')
    .eq('department_id', departmentId)
    .eq('series_year', seriesYear)
    .ilike('series_month', seriesMonth)
    .maybeSingle();

  if (existingSeries?.id) {
    seriesId = String(existingSeries.id);
  } else {
    const seriesCode = normalizeKnecSeriesCode(seriesMonth, seriesYear);
    const { data: createdSeries, error: serErr } = await admin
      .from('knec_exam_series')
      .insert({
        department_id: departmentId,
        series_code: seriesCode,
        series_name: `${seriesMonth} ${seriesYear}`,
        series_month: seriesMonth,
        series_year: seriesYear,
        status: effects.targetSeriesStatus,
        notes: 'Created from verified student KNEC sitting submission',
        updated_at: nowIso,
      })
      .select('id')
      .single();

    if (serErr || !createdSeries) {
      return {
        status: 'error',
        message: `Unable to create KNEC series ${seriesMonth} ${seriesYear}: ${serErr?.message ?? 'Unknown error'}`,
      };
    }
    seriesId = String(createdSeries.id);
  }

  // 2. Update student's authoritative KNEC index number
  const { error: stuUpdateErr } = await admin
    .from('students')
    .update({ knec_index_number: knecIndexNumber })
    .eq('id', submission.student_id)
    .eq('department_id', departmentId);

  if (stuUpdateErr) {
    return { status: 'error', message: `Unable to update student KNEC index: ${stuUpdateErr.message}` };
  }

  // 3. Sync historical / series booking and paper results so progression + resits stay exact
  const { data: existingBooking } = await admin
    .from('student_knec_bookings')
    .select('id,booking_type,booking_status')
    .eq('student_id', submission.student_id)
    .eq('series_id', seriesId)
    .maybeSingle();

  const admSuffix = String(stuRow.admission_number ?? '').replace(/[^a-zA-Z0-9]/g, '').slice(-6);
  const seriesCode = normalizeKnecSeriesCode(seriesMonth, seriesYear);
  let bookingId: string;

  if (existingBooking?.id && existingBooking.booking_status !== 'cancelled') {
    bookingId = String(existingBooking.id);
    await admin
      .from('student_knec_bookings')
      .update({
        knec_index_number: knecIndexNumber,
        updated_at: nowIso,
      })
      .eq('id', bookingId);

    const { data: existingModPapers } = await admin
      .from('student_knec_booking_papers')
      .select('id,paper_code')
      .eq('booking_id', bookingId)
      .eq('module_id', moduleId);

    const statusByCode = new Map(effects.paperUpdates.map((p) => [p.paperCode, p.paperStatus]));

    if ((existingModPapers ?? []).length > 0) {
      for (const ep of existingModPapers ?? []) {
        const nextPaperStatus = statusByCode.get(String(ep.paper_code));
        if (nextPaperStatus) {
          await admin
            .from('student_knec_booking_papers')
            .update({ paper_status: nextPaperStatus, updated_at: nowIso })
            .eq('id', ep.id);
        }
      }
    } else if (effects.paperUpdates.length > 0) {
      await admin.from('student_knec_booking_papers').upsert(
        effects.paperUpdates.map((p) => ({
          booking_id: bookingId,
          department_id: departmentId,
          student_id: submission.student_id,
          series_id: seriesId,
          module_id: moduleId,
          paper_id: p.paperId,
          paper_code: p.paperCode,
          paper_name: p.paperName,
          is_resit: p.isResit,
          paper_status: p.paperStatus,
        })),
        { onConflict: 'booking_id,paper_code' },
      );
    }

    const { data: allBookingPapers } = await admin
      .from('student_knec_booking_papers')
      .select('paper_status')
      .eq('booking_id', bookingId);

    const allRecorded = (allBookingPapers ?? []).every((bp) =>
      ['passed', 'referred', 'absent', 'cancelled'].includes(String(bp.paper_status)),
    );
    if (allRecorded) {
      await admin
        .from('student_knec_bookings')
        .update({ booking_status: 'results_recorded', updated_at: nowIso })
        .eq('id', bookingId);
    } else if (effects.bookingStatus === 'sat') {
      await admin
        .from('student_knec_bookings')
        .update({ booking_status: 'sat', updated_at: nowIso })
        .eq('id', bookingId);
    }
  } else {
    const { data: upsertedBooking, error: bookErr } = await admin
      .from('student_knec_bookings')
      .upsert(
        {
          department_id: departmentId,
          student_id: submission.student_id,
          series_id: seriesId,
          knec_index_number: knecIndexNumber,
          booking_type: 'historical',
          booking_status: effects.bookingStatus,
          clearance_ref: `ICMHS/KNEC/${seriesCode}/${admSuffix}`,
          hod_cleared_at: nowIso,
          hod_cleared_by: profile.id,
          notes: trimmedReviewNotes ?? submission.student_notes ?? 'Verified student KNEC sitting',
          updated_at: nowIso,
        },
        { onConflict: 'student_id,series_id' },
      )
      .select('id')
      .single();

    if (bookErr || !upsertedBooking) {
      return { status: 'error', message: `Failed recording verified sitting: ${bookErr?.message ?? 'Unknown error'}` };
    }
    bookingId = String(upsertedBooking.id);

    if (existingBooking?.id) {
      await admin.from('student_knec_booking_papers').delete().eq('booking_id', bookingId);
    }

    if (effects.paperUpdates.length > 0) {
      const { error: paperInsErr } = await admin.from('student_knec_booking_papers').upsert(
        effects.paperUpdates.map((p) => ({
          booking_id: bookingId,
          department_id: departmentId,
          student_id: submission.student_id,
          series_id: seriesId,
          module_id: moduleId,
          paper_id: p.paperId,
          paper_code: p.paperCode,
          paper_name: p.paperName,
          is_resit: p.isResit,
          paper_status: p.paperStatus,
        })),
        { onConflict: 'booking_id,paper_code' },
      );
      if (paperInsErr) {
        return { status: 'error', message: `Failed saving verified papers: ${paperInsErr.message}` };
      }
    }
  }

  // 4. Upsert student_knec_module_statuses
  const { error: modStatusErr } = await admin.from('student_knec_module_statuses').upsert(
    {
      student_id: submission.student_id,
      module_id: moduleId,
      department_id: departmentId,
      status: effects.moduleStatus,
      completion_source: 'student_verified',
      completed_series_id: effects.moduleStatus === 'completed' ? seriesId : null,
      knec_index_number: knecIndexNumber,
      resit_paper_codes: effects.resitPaperCodes,
      notes: trimmedReviewNotes ?? submission.student_notes ?? null,
      updated_by: profile.id,
      updated_at: nowIso,
    },
    { onConflict: 'student_id,module_id' },
  );

  if (modStatusErr) {
    return { status: 'error', message: `Failed updating module status: ${modStatusErr.message}` };
  }

  await syncSharedTransitionUpdatesToPeer({
    admin,
    departmentId,
    studentId: String(submission.student_id),
    knecIndexNumber,
    syncKnecIndex: true,
    moduleUpdates: [
      {
        moduleId,
        status: effects.moduleStatus,
        completionSource: 'student_verified',
        completedSeriesId: effects.moduleStatus === 'completed' ? seriesId : null,
        resitPaperCodes: effects.resitPaperCodes,
        notes: trimmedReviewNotes ?? submission.student_notes ?? null,
        updatedBy: profile.id,
      },
    ],
  });

  // 5. Mark submission approved with final verified values
  const { error: approveErr } = await admin
    .from('student_knec_detail_submissions')
    .update({
      series_id: seriesId,
      series_month: seriesMonth,
      series_year: seriesYear,
      knec_index_number: knecIndexNumber,
      sitting_outcome: sittingOutcome,
      failed_paper_codes: effects.resitPaperCodes,
      approval_status: 'approved',
      review_notes: trimmedReviewNotes,
      reviewed_by: profile.id,
      reviewed_at: nowIso,
      updated_at: nowIso,
    })
    .eq('id', submission.id)
    .eq('department_id', departmentId);

  if (approveErr) {
    return { status: 'error', message: `Applied updates, but failed closing submission: ${approveErr.message}` };
  }

  revalidatePath('/assessment/knec');
  revalidatePath('/student/knec');
  return {
    status: 'success',
    message: `Verified & approved KNEC sitting (${seriesMonth} ${seriesYear}) for index ${knecIndexNumber}.`,
  };
}
