import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

import {
  computeKnecDueCandidates,
  getUpcomingKnecSeriesSlots,
} from '@/features/knec/due-forecast';
import { getHodKnecDashboardData } from '@/features/knec/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const data = await getHodKnecDashboardData();
  if (!data) {
    return NextResponse.json({ message: 'No active department.' }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const seriesCode = (searchParams.get('seriesCode') ?? 'all').trim();
  const trackFilter = (searchParams.get('track') ?? 'all').trim();
  const moduleFilter = (searchParams.get('module') ?? 'all').trim();
  const excludeBooked = searchParams.get('excludeBooked') !== 'false';
  const excludeInactive = searchParams.get('excludeInactive') !== 'false';

  const upcomingSlots = getUpcomingKnecSeriesSlots(new Date(), 9, data.series);
  const dueRows = computeKnecDueCandidates({
    students: data.students,
    upcomingSlots,
    targetSeriesCode: seriesCode,
    trackFilter,
    moduleFilter,
    excludeAlreadyBooked: excludeBooked,
    excludeInactive,
  });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Due for KNEC');

  ws.columns = [
    { header: 'No.', key: 'sn', width: 6 },
    { header: 'Student Name', key: 'studentName', width: 28 },
    { header: 'Admission No.', key: 'admissionNumber', width: 20 },
    { header: 'Module', key: 'moduleCode', width: 14 },
    { header: 'Series', key: 'seriesName', width: 16 },
    { header: 'Course', key: 'programmeCode', width: 10 },
    { header: 'Cohort', key: 'cohortName', width: 18 },
    { header: 'Type', key: 'dueType', width: 12 },
    { header: 'Advised Fee (KES)', key: 'feeKes', width: 16 },
    { header: 'KNEC Index No.', key: 'knecIndex', width: 18 },
    { header: 'Module I Biodata', key: 'biodata', width: 16 },
    { header: 'Readiness', key: 'readiness', width: 26 },
  ];

  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2E8F0' },
  };

  dueRows.forEach((row, idx) => {
    ws.addRow({
      sn: idx + 1,
      studentName: row.studentName,
      admissionNumber: row.admissionNumber,
      moduleCode: row.moduleCode,
      seriesName: row.seriesName,
      programmeCode: row.programmeCode,
      cohortName: row.cohortName ?? '—',
      dueType: row.dueType === 'resit' ? 'RESIT' : 'NORMAL',
      feeKes: row.advisedFeeKes,
      knecIndex: row.knecIndexNumber ?? 'Pending',
      biodata: row.missingBiodataCount > 0 ? `Missing (${row.missingBiodataCount})` : 'Complete',
      readiness: row.readinessReason,
    });
  });

  const arrayBuffer = await wb.xlsx.writeBuffer();
  const safeCode = seriesCode.toUpperCase() === 'ALL' ? 'Upcoming_Series' : seriesCode.replace(/[^A-Za-z0-9_-]/g, '');

  return new NextResponse(Buffer.from(arrayBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="KNEC_Due_Candidates_${safeCode}.xlsx"`,
      'Cache-Control': 'no-store',
    },
  });
}
