import { NextResponse } from 'next/server';
import ExcelJS from 'exceljs';

import { requireHodAccess } from '@/features/auth/authorization';
import { filterKnecProgressStudents } from '@/features/knec/filters';
import { getHodKnecDashboardData } from '@/features/knec/queries';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function formatOverallStatus(status: string): string {
  switch (status) {
    case 'completed':
      return 'KNEC Completed';
    case 'booked':
      return 'Booked in Series';
    case 'resit_pending':
      return 'Resit Pending';
    case 'in_progress':
      return 'In Progress';
    default:
      return 'Not Started';
  }
}

export async function GET(request: Request) {
  await requireHodAccess();
  const data = await getHodKnecDashboardData();
  if (!data) {
    return NextResponse.json({ message: 'No active department.' }, { status: 400 });
  }

  const { searchParams } = new URL(request.url);
  const seriesId = (searchParams.get('seriesId') ?? 'all').trim() || 'all';
  const trackFilter = (searchParams.get('track') ?? 'all').trim() || 'all';
  const moduleFilter = (searchParams.get('module') ?? 'all').trim() || 'all';
  const deptStatusFilter = (searchParams.get('deptStatus') ?? 'all').trim() || 'all';
  const knecStatusFilter = (searchParams.get('knecStatus') ?? 'all').trim() || 'all';
  const searchQuery = (searchParams.get('search') ?? '').trim();

  const filtered = filterKnecProgressStudents(data.students, {
    searchQuery,
    trackFilter,
    deptStatusFilter,
    knecStatusFilter,
    seriesFilter: seriesId,
    moduleFilter,
  });

  const selectedSeries =
    seriesId !== 'all' ? data.series.find((s) => s.id === seriesId) ?? null : null;

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('KNEC Student Progress');

  ws.columns = [
    { header: 'No.', key: 'sn', width: 6 },
    { header: 'Admission No.', key: 'adm', width: 20 },
    { header: 'Student Name', key: 'name', width: 28 },
    { header: 'Programme', key: 'programme', width: 12 },
    { header: 'Cohort', key: 'cohort', width: 16 },
    { header: 'KNEC Index No.', key: 'knecIndex', width: 18 },
    { header: 'KCSE Index No.', key: 'kcseIndex', width: 18 },
    { header: 'National ID', key: 'nationalId', width: 16 },
    { header: 'Phone No.', key: 'phone', width: 16 },
    { header: 'Dept Status', key: 'deptStatus', width: 16 },
    { header: 'Required Modules', key: 'requiredMods', width: 22 },
    { header: 'Completed Modules', key: 'completedMods', width: 22 },
    { header: 'Booked Series', key: 'bookedSeries', width: 24 },
    { header: 'Pending / Resit Modules', key: 'openMods', width: 26 },
    { header: 'Progress', key: 'progress', width: 12 },
    { header: 'Completion %', key: 'percent', width: 14 },
    { header: 'Overall KNEC Status', key: 'overallStatus', width: 18 },
  ];

  ws.getRow(1).font = { bold: true };
  ws.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE2E8F0' },
  };
  for (const colIdx of [2, 6, 7, 8, 9]) {
    ws.getColumn(colIdx).numFmt = '@';
  }

  filtered.forEach((s, idx) => {
    const requiredMods = s.modules.map((m) => m.module.moduleCode).join('; ');
    const completedMods = s.modules
      .filter((m) => m.status === 'completed' || m.status === 'exempt')
      .map((m) => m.module.moduleCode)
      .join('; ');
    const openMods = s.modules
      .filter((m) => m.status === 'pending' || m.status === 'resit' || m.status === 'booked')
      .map((m) => (m.status === 'resit' ? `${m.module.moduleCode} (resit)` : m.module.moduleCode))
      .join('; ');

    const bookedSeriesNames = Array.from(
      new Set(
        s.bookings
          .filter(
            (b) =>
              b.bookingStatus !== 'cancelled' &&
              (seriesId === 'all' || b.seriesId === seriesId),
          )
          .map((b) => b.seriesName)
          .filter(Boolean),
      ),
    ).join('; ');

    ws.addRow({
      sn: idx + 1,
      adm: s.admissionNumber,
      name: s.fullName,
      programme: s.programmeCode,
      cohort: s.cohortName ?? '',
      knecIndex: s.knecIndexNumber ?? '',
      kcseIndex: s.kcseIndexNumber ?? '',
      nationalId: s.nationalIdNumber ?? '',
      phone: s.phoneNumber ?? '',
      deptStatus: s.academicPhase || s.lifecycleStatus,
      requiredMods,
      completedMods,
      bookedSeries: bookedSeriesNames,
      openMods,
      progress: `${s.completedCount}/${s.requiredCount}`,
      percent: `${s.completionPercent}%`,
      overallStatus: formatOverallStatus(s.overallStatus),
    });
  });

  const buffer = await wb.xlsx.writeBuffer();
  const seriesSuffix = selectedSeries
    ? selectedSeries.seriesCode.replace(/[^A-Za-z0-9_-]/g, '')
    : 'All_Series';
  const filename = `KNEC_Student_Progress_${seriesSuffix}.xlsx`;

  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'private, no-store',
    },
  });
}
