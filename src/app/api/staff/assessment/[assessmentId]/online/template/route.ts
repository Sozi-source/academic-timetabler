import ExcelJS from 'exceljs';
import { NextResponse } from 'next/server';

import { getAssessmentPopulationWorkspace } from '@/features/assessment/population-workspace';
import { requireTrainerAccess } from '@/features/auth/authorization';
import { trainerCanAccessAssessment } from '@/features/staff-assessment/authorization';
import { getStaffOnlineMarkState } from '@/features/staff-assessment/online-marks-query';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

interface RouteContext {
  params: Promise<{
    assessmentId: string;
  }>;
}

function safeFilenameBase(value: string): string {
  const cleaned = value
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[. ]+$/g, '');
  return cleaned || 'Marksheet';
}

export async function GET(
  _request: Request,
  { params }: RouteContext,
) {
  await requireTrainerAccess();
  const { assessmentId } = await params;

  if (!(await trainerCanAccessAssessment(assessmentId))) {
    return NextResponse.json(
      { message: 'This assessment is outside your Teaching Allocations.' },
      { status: 403 },
    );
  }

  const [population, markState] = await Promise.all([
    getAssessmentPopulationWorkspace(assessmentId),
    getStaffOnlineMarkState(assessmentId),
  ]);

  const marksByStudent = new Map(markState.map((item) => [item.studentId, item]));
  const examOpen = Boolean(population.trainerExamEntryOpen);
  const unitLabel = [population.unit.code, population.unit.name].filter(Boolean).join(' - ');
  const cohortLabel = population.cohort?.name ?? 'All participating cohorts';
  const periodLabel = [population.academicPeriod.code, population.academicPeriod.name]
    .filter(Boolean)
    .join(' · ');

  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Academic Planning System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Marks Entry', {
    views: [{ state: 'frozen', ySplit: 5 }],
    pageSetup: {
      orientation: 'landscape',
      paperSize: 9,
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
    },
  });

  // Title banner
  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = `MARKS ENTRY TEMPLATE — ${unitLabel || 'Unit'}`;
  titleCell.font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF0B4F4A' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(1).height = 28;

  // Subtitle / metadata
  sheet.mergeCells('A2:K2');
  const metaCell = sheet.getCell('A2');
  metaCell.value = `Cohort: ${cohortLabel}   |   Semester: ${periodLabel || '—'}   |   Students: ${population.students.length}`;
  metaCell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FF173B35' } };
  metaCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE8F4F2' } };
  metaCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(2).height = 20;

  // Concise instructions
  sheet.mergeCells('A3:K3');
  const noteCell = sheet.getCell('A3');
  noteCell.value = examOpen
    ? 'Instructions: Fill marks in the white columns only. Leave blank if ungraded. Type AB for absent. Do not edit Admission Number.'
    : 'Instructions: Fill coursework marks (Assignment, Presentation, RAT, CAT) only. Final Exam column is currently locked. Type AB for absent. Do not edit Admission Number.';
  noteCell.font = { name: 'Calibri', size: 9, italic: true, color: { argb: 'FF4D645E' } };
  noteCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FBFA' } };
  noteCell.alignment = { vertical: 'middle', horizontal: 'left', indent: 1 };
  sheet.getRow(3).height = 18;

  sheet.getRow(4).height = 6;

  // Header row (Row 5 — detected automatically by parseBulkMarksSpreadsheet)
  const headers = [
    'Admission Number',
    'Student Name',
    'Cohort',
    'Assignment (/5)',
    'Presentation (/10)',
    'RAT (/15)',
    'CAT (/15)',
    examOpen ? 'Exam (/70)' : 'Exam (/70) [Locked]',
    'RAT/CAT Avg (/15)',
    'Coursework (/30)',
    'Final Total (/100)',
  ];

  const headerRow = sheet.getRow(5);
  headerRow.height = 26;
  headers.forEach((label, index) => {
    const cell = headerRow.getCell(index + 1);
    cell.value = label;
    const isLockedExam = index === 7 && !examOpen;
    cell.font = {
      name: 'Calibri',
      size: 10,
      bold: true,
      color: { argb: isLockedExam ? 'FF475569' : 'FFFFFFFF' },
    };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: isLockedExam ? 'FFCBD5E1' : index >= 8 ? 'FF1E5E59' : 'FF0F766E' },
    };
    cell.alignment = { vertical: 'middle', horizontal: index < 3 ? 'left' : 'center', wrapText: true };
    cell.border = {
      top: { style: 'thin', color: { argb: 'FF0B4F4A' } },
      bottom: { style: 'medium', color: { argb: 'FF0B4F4A' } },
      left: { style: 'thin', color: { argb: 'FFCBD5E1' } },
      right: { style: 'thin', color: { argb: 'FFCBD5E1' } },
    };
  });

  const thinBorder: Partial<ExcelJS.Borders> = {
    top: { style: 'thin', color: { argb: 'FFDCE7E4' } },
    bottom: { style: 'thin', color: { argb: 'FFDCE7E4' } },
    left: { style: 'thin', color: { argb: 'FFDCE7E4' } },
    right: { style: 'thin', color: { argb: 'FFDCE7E4' } },
  };

  population.students.forEach((student, idx) => {
    const rowNo = 6 + idx;
    const existing = marksByStudent.get(student.studentId);
    const row = sheet.getRow(rowNo);
    row.height = 20;

    row.getCell(1).value = student.admissionNumber;
    row.getCell(2).value = student.fullName;
    row.getCell(3).value = student.cohortName ?? population.cohort?.name ?? '';
    row.getCell(4).value = existing?.assignment ?? null;
    row.getCell(5).value = existing?.presentation ?? null;
    row.getCell(6).value = existing?.rat ?? null;
    row.getCell(7).value = existing?.catAbsent ? 'AB' : (existing?.cat ?? null);
    row.getCell(8).value = student.attendanceStatus === 'absent' ? 'AB' : (existing?.exam ?? null);

    // Live Excel formulas (skipped cleanly when importing back)
    row.getCell(9).value = {
      formula: `IF(AND(F${rowNo}="",G${rowNo}=""),"",IF(AND(ISNUMBER(F${rowNo}),ISNUMBER(G${rowNo})),ROUND((F${rowNo}+G${rowNo})/2,2),IF(ISNUMBER(F${rowNo}),F${rowNo},IF(ISNUMBER(G${rowNo}),G${rowNo},""))))`,
    };
    row.getCell(10).value = {
      formula: `IF(AND(D${rowNo}="",E${rowNo}="",I${rowNo}=""),"",ROUND(N(D${rowNo})+N(E${rowNo})+N(I${rowNo}),2))`,
    };
    row.getCell(11).value = {
      formula: `IF(OR(H${rowNo}="AB",H${rowNo}="Absent"),"AB",IF(AND(ISNUMBER(J${rowNo}),ISNUMBER(H${rowNo})),ROUND(J${rowNo}+H${rowNo},2),""))`,
    };

    for (let col = 1; col <= 11; col += 1) {
      const cell = row.getCell(col);
      cell.border = thinBorder;
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF173B35' } };

      if (col <= 3) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } };
        cell.alignment = { vertical: 'middle', horizontal: 'left' };
      } else if (col === 8 && !examOpen) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
        cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF64748B' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else if (col >= 9) {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF0F9F7' } };
        cell.font = { name: 'Calibri', size: 10, bold: col === 11, color: { argb: 'FF0B4F4A' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      } else {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
        cell.alignment = { vertical: 'middle', horizontal: 'center' };
      }
    }

    // Excel validation hints for editable numeric columns
    row.getCell(4).dataValidation = {
      type: 'decimal',
      operator: 'between',
      allowBlank: true,
      formulae: [0, 5],
      errorTitle: 'Invalid Assignment Mark',
      error: 'Enter a number between 0 and 5.',
    };
    row.getCell(5).dataValidation = {
      type: 'decimal',
      operator: 'between',
      allowBlank: true,
      formulae: [0, 10],
      errorTitle: 'Invalid Presentation Mark',
      error: 'Enter a number between 0 and 10.',
    };
    row.getCell(6).dataValidation = {
      type: 'decimal',
      operator: 'between',
      allowBlank: true,
      formulae: [0, 15],
      errorTitle: 'Invalid RAT Mark',
      error: 'Enter a number between 0 and 15.',
    };
  });

  // Column widths
  const widths = [20, 28, 18, 15, 16, 11, 11, 15, 15, 15, 15];
  widths.forEach((width, index) => {
    sheet.getColumn(index + 1).width = width;
  });

  const buffer = await workbook.xlsx.writeBuffer();
  const filename = `${safeFilenameBase(unitLabel || 'Unit')} - Marks Template.xlsx`;

  return new NextResponse(Buffer.from(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
