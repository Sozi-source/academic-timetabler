import { NextResponse } from 'next/server';

import {
  matchAndValidateBulkMarks,
  parseBulkMarksSpreadsheet,
  type StudentRosterCandidate,
} from '@/features/assessment/marks/bulk-upload-parser';
import { getAssessmentPopulationWorkspace } from '@/features/assessment/population-workspace';
import { requireTrainerAccess } from '@/features/auth/authorization';
import { trainerCanAccessAssessment } from '@/features/staff-assessment/authorization';
import {
  getStaffOnlineMarkComponentSubmissions,
  getStaffOnlineMarkState,
} from '@/features/staff-assessment/online-marks-query';
import { createClient } from '@/lib/supabase/server';

interface RouteContext {
  params: Promise<{
    assessmentId: string;
  }>;
}

export async function POST(
  request: Request,
  { params }: RouteContext,
) {
  const profile = await requireTrainerAccess();
  const isHodOrAdmin = profile.role === 'hod' || profile.role === 'system_admin';

  const { assessmentId } = await params;

  if (!(await trainerCanAccessAssessment(assessmentId))) {
    return NextResponse.json(
      { message: 'This assessment is outside your Teaching Allocations.' },
      { status: 403 },
    );
  }

  const formData = await request.formData().catch(() => null);
  if (!formData) {
    return NextResponse.json(
      { message: 'Invalid form data.' },
      { status: 400 },
    );
  }

  const file = formData.get('file') as File | null;
  const action = (formData.get('action') as string) || 'preview';

  if (!file) {
    return NextResponse.json(
      { message: 'A spreadsheet file (.xlsx or .csv) is required.' },
      { status: 400 },
    );
  }

  try {
    const population = await getAssessmentPopulationWorkspace(assessmentId);
    const roster: StudentRosterCandidate[] = population.students.map((s) => ({
      studentId: s.studentId,
      admissionNumber: s.admissionNumber,
      fullName: s.fullName,
      attendanceStatus: s.attendanceStatus,
    }));

    const arrayBuffer = await file.arrayBuffer();
    const rawRows = await parseBulkMarksSpreadsheet(arrayBuffer);
    const summary = matchAndValidateBulkMarks(rawRows, roster);

    if (action === 'preview') {
      return NextResponse.json({
        success: true,
        summary,
      });
    }

    if (action === 'commit') {
      if (!isHodOrAdmin && !population.trainerEntryOpen) {
        return NextResponse.json(
          { message: 'Mark entry is currently locked by the department.' },
          { status: 403 },
        );
      }

      if (summary.errorCount > 0) {
        return NextResponse.json(
          {
            message: 'Validation errors prevent saving marks. Review the errors below.',
            errors: summary.errors,
            summary,
          },
          { status: 400 },
        );
      }

      if (summary.matchedCount === 0) {
        return NextResponse.json(
          {
            message: 'No matching students were found in this spreadsheet.',
            summary,
          },
          { status: 400 },
        );
      }

      const targetAssessmentId = population.assessmentId;
      const [existingMarks, componentSubmissions] = await Promise.all([
        getStaffOnlineMarkState(targetAssessmentId),
        getStaffOnlineMarkComponentSubmissions(targetAssessmentId),
      ]);

      const existingByStudent = new Map(existingMarks.map((item) => [item.studentId, item]));
      const cohortByStudent = new Map(
        population.students.map((student) => [student.studentId, student.cohortId ?? null]),
      );

      const isComponentSubmitted = (component: 'cat' | 'final', cohortId: string | null) =>
        componentSubmissions.some(
          (sub) =>
            sub.component === component &&
            (cohortId === null || sub.cohortId === null || sub.cohortId === cohortId),
        );

      const canEditCat = isHodOrAdmin || Boolean(population.trainerCatEntryOpen);
      const canEditExam = isHodOrAdmin || Boolean(population.trainerExamEntryOpen);

      const entries = summary.matched.map((m) => {
        const existing = existingByStudent.get(m.studentId);
        const cohortId = cohortByStudent.get(m.studentId) ?? null;
        const catLocked = !canEditCat || (!isHodOrAdmin && isComponentSubmitted('cat', cohortId));
        const examLocked = !canEditExam || (!isHodOrAdmin && isComponentSubmitted('final', cohortId));

        return {
          student_id: m.studentId,
          assignment: catLocked ? (existing?.assignment ?? null) : m.assignment,
          presentation: catLocked ? (existing?.presentation ?? null) : m.presentation,
          rat: catLocked ? (existing?.rat ?? null) : m.rat,
          cat: catLocked ? (existing?.cat ?? null) : m.cat,
          cat_absent: catLocked ? Boolean(existing?.catAbsent) : Boolean(existing?.catAbsent && m.cat === null),
          exam:
            m.attendanceStatus === 'absent'
              ? null
              : examLocked
                ? (existing?.exam ?? null)
                : m.exam,
        };
      });

      const supabase = await createClient();
      const { data, error } = await supabase.rpc('save_assessment_online_marks', {
        target_assessment_id: targetAssessmentId,
        target_entries: entries,
      });

      if (error) {
        return NextResponse.json(
          { message: error.message },
          { status: error.code === '42501' ? 403 : 409 },
        );
      }

      return NextResponse.json({
        success: true,
        savedCount: entries.length,
        summary,
        draft: data,
      });
    }

    return NextResponse.json(
      { message: `Unsupported action: ${action}` },
      { status: 400 },
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Unable to parse spreadsheet.';
    return NextResponse.json({ message }, { status: 400 });
  }
}
