import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  Header,
  Packer,
  PageNumber,
  PageOrientation,
  Paragraph,
  SectionType,
  ShadingType,
  Table,
  TableCell,
  TableLayoutType,
  TableRow,
  TextRun,
  VerticalAlign,
  WidthType,
} from 'docx';

import { compareCohortsChronologically } from '@/lib/timetable/cohort-order';
import { getMasterSessionPresentation } from './master-presentation';
import { formatVenueLabel } from './venue-label';
import type {
  TimetableReportGroup,
  TimetableReportRow,
  TimetableReportsData,
} from './types';

const INSTITUTION_NAME = 'IMPERIAL COLLEGE OF MEDICAL AND HEALTH SCIENCES';
const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
// docx swaps explicit dimensions when landscape orientation is requested.
const PAGE_WIDTH_DXA = 12_240;
const PAGE_HEIGHT_DXA = 15_840;
const PAGE_MARGIN_DXA = 720;
const TABLE_WIDTH_DXA = 14_280;
const TABLE_INDENT_DXA = 120;
const COLUMN_WIDTHS = [1_200, 2_100, 3_660, 3_660, 3_660] as const;
const CELL_MARGINS = { top: 80, bottom: 80, left: 120, right: 120 } as const;
const PERSONAL_PAGE_WIDTH_DXA = 12_240;
const PERSONAL_PAGE_HEIGHT_DXA = 15_840;
const PERSONAL_PAGE_MARGIN_DXA = 864;
const PERSONAL_TABLE_WIDTH_DXA = 10_392;
const PERSONAL_COLUMN_WIDTHS = [1_200, 3_064, 3_064, 3_064] as const;

const standardSlots = [
  { label: '8:00 AM - 10:00 AM', startsAt: '08:00', endsAt: '10:00' },
  { label: '10:30 AM - 12:30 PM', startsAt: '10:30', endsAt: '12:30' },
  { label: '2:00 PM - 4:00 PM', startsAt: '14:00', endsAt: '16:00' },
] as const;

const border = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: '94A3B8',
} as const;

const cellBorders = {
  top: border,
  bottom: border,
  left: border,
  right: border,
} as const;

function minutes(value: string) {
  const [hours, mins] = value.slice(0, 5).split(':').map(Number);
  return (hours * 60) + mins;
}

function overlapsSlot(
  row: TimetableReportRow,
  slot: (typeof standardSlots)[number],
) {
  return minutes(row.startsAt) < minutes(slot.endsAt)
    && minutes(row.endsAt) > minutes(slot.startsAt);
}

function cohortCodes(row: TimetableReportRow) {
  const codes = row.participantCohorts.map((cohort) => cohort.code);
  return codes.length > 0 ? codes : [row.cohort];
}

function rowsForCell(
  rows: TimetableReportRow[],
  day: string,
  cohortCode: string,
  slot: (typeof standardSlots)[number],
) {
  return rows.filter((row) =>
    row.day.toLowerCase() === day.toLowerCase()
      && cohortCodes(row).includes(cohortCode)
      && overlapsSlot(row, slot),
  );
}

function departmentHeading(departmentName: string) {
  const normalized = departmentName.trim();
  return /department$/i.test(normalized)
    ? normalized
    : `${normalized} Department`;
}

function textCell({
  text,
  width,
  style,
  fill,
}: {
  text: string;
  width: number;
  style: string;
  fill?: string;
}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: CELL_MARGINS,
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    shading: fill
      ? { fill, type: ShadingType.CLEAR, color: 'auto' }
      : undefined,
    children: [
      new Paragraph({
        style,
        alignment: AlignmentType.CENTER,
        children: [new TextRun(text)],
      }),
    ],
  });
}

export function masterSessionParagraphs(
  rows: TimetableReportRow[],
) {
  if (rows.length === 0) {
    return [new Paragraph({ style: 'MasterEmpty', text: '' })];
  }

  return rows.flatMap((row, index) => {
    const presentation = getMasterSessionPresentation(row);

    return [
      new Paragraph({
        style: 'MasterUnit',
        spacing: { before: index === 0 ? 0 : 120, after: 30, line: 260 },
        children: [new TextRun(presentation.unitLabel)],
      }),
      new Paragraph({
        style: 'MasterTrainer',
        children: [
          new TextRun({ bold: true, text: 'Trainer: ' }),
          new TextRun(presentation.trainer),
        ],
      }),
      new Paragraph({
        style: 'MasterVenue',
        children: [
          new TextRun({ bold: true, text: 'Venue: ' }),
          new TextRun(presentation.venue),
        ],
      }),
    ];
  });
}

function sessionCell(
  rows: TimetableReportRow[],
  width: number,
) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: CELL_MARGINS,
    borders: cellBorders,
    verticalAlign: VerticalAlign.CENTER,
    children: masterSessionParagraphs(rows),
  });
}

function createMasterTable(data: TimetableReportsData) {
  const cohortCodesForReport = Array.from(new Set(
    data.rows.flatMap(cohortCodes),
  )).sort((left, right) => left.localeCompare(right));

  const headerRow = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      textCell({ text: 'DAY', width: COLUMN_WIDTHS[0], style: 'MasterTableHeader', fill: '8A001C' }),
      textCell({ text: 'COHORT', width: COLUMN_WIDTHS[1], style: 'MasterTableHeader', fill: '8A001C' }),
      ...standardSlots.map((slot, index) => textCell({
        text: slot.label,
        width: COLUMN_WIDTHS[index + 2],
        style: 'MasterTableHeader',
        fill: '8A001C',
      })),
    ],
  });

  const timetableRows = WEEKDAYS.flatMap((day) =>
    cohortCodesForReport.map((cohortCode) => new TableRow({
      cantSplit: true,
      children: [
        textCell({
          text: day.toUpperCase(),
          width: COLUMN_WIDTHS[0],
          style: 'MasterDay',
          fill: 'DCEAF3',
        }),
        textCell({
          text: cohortCode,
          width: COLUMN_WIDTHS[1],
          style: 'MasterCohort',
          fill: 'EAF2F8',
        }),
        ...standardSlots.map((slot, index) => sessionCell(
          rowsForCell(data.rows, day, cohortCode, slot),
          COLUMN_WIDTHS[index + 2],
        )),
      ],
    })),
  );

  return new Table({
    width: { size: TABLE_WIDTH_DXA, type: WidthType.DXA },
    indent: { size: TABLE_INDENT_DXA, type: WidthType.DXA },
    columnWidths: [...COLUMN_WIDTHS],
    layout: TableLayoutType.FIXED,
    margins: CELL_MARGINS,
    rows: [headerRow, ...timetableRows],
  });
}

export async function buildMasterTimetableDocx({
  data,
  departmentName,
  periodLabel,
  generatedOn,
}: {
  data: TimetableReportsData;
  departmentName: string;
  periodLabel: string;
  generatedOn: string;
}) {
  // compact_reference_guide preset with one named timetable_landscape
  // override: Letter landscape, 0.5-inch margins and a 14,280-DXA table.
  const document = new Document({
    creator: departmentName,
    title: `${departmentHeading(departmentName)} Master Timetable - ${periodLabel}`,
    description: 'Editable department master timetable',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22, color: '111827' },
          paragraph: { spacing: { before: 0, after: 120, line: 300 } },
        },
      },
      paragraphStyles: [
        {
          id: 'MasterInstitution',
          name: 'Master Institution',
          basedOn: 'Normal',
          next: 'MasterDepartment',
          quickFormat: true,
          run: { font: 'Calibri', size: 30, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 60, line: 300 } },
        },
        {
          id: 'MasterDepartment',
          name: 'Master Department',
          basedOn: 'Normal',
          next: 'MasterTitle',
          quickFormat: true,
          run: { font: 'Calibri', size: 26, bold: true, color: '8A001C', allCaps: true },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 40, line: 300 } },
        },
        {
          id: 'MasterTitle',
          name: 'Master Timetable Title',
          basedOn: 'Normal',
          next: 'MasterSubtitle',
          quickFormat: true,
          run: { font: 'Calibri', size: 28, bold: true, color: '111827' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 40, line: 300 } },
        },
        {
          id: 'MasterSubtitle',
          name: 'Master Timetable Subtitle',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { font: 'Calibri', size: 18, color: '475569' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 180, line: 300 } },
        },
        {
          id: 'MasterTableHeader',
          name: 'Master Table Header',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 18, bold: true, color: 'FFFFFF' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 260 } },
        },
        {
          id: 'MasterDay',
          name: 'Master Day',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 17, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 260 } },
        },
        {
          id: 'MasterCohort',
          name: 'Master Cohort',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 17, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 260 } },
        },
        {
          id: 'MasterUnit',
          name: 'Master Unit',
          basedOn: 'Normal',
          next: 'MasterTrainer',
          run: { font: 'Calibri', size: 20, bold: true, color: '0B2545' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 30, line: 260 } },
        },
        {
          id: 'MasterTrainer',
          name: 'Master Trainer',
          basedOn: 'Normal',
          next: 'MasterVenue',
          run: { font: 'Calibri', size: 17, color: '334155' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20, line: 240 } },
        },
        {
          id: 'MasterVenue',
          name: 'Master Venue',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 16, italics: true, color: '64748B' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240 } },
        },
        {
          id: 'MasterEmpty',
          name: 'Master Empty Cell',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 16, color: '94A3B8' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240 } },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: {
              width: PAGE_WIDTH_DXA,
              height: PAGE_HEIGHT_DXA,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: PAGE_MARGIN_DXA,
              right: PAGE_MARGIN_DXA,
              bottom: PAGE_MARGIN_DXA,
              left: PAGE_MARGIN_DXA,
              header: 360,
              footer: 360,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `${departmentHeading(departmentName)} | ${periodLabel}`,
                    font: 'Calibri',
                    size: 16,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    children: [
                      `Editable master timetable | Generated ${generatedOn} | Page `,
                      PageNumber.CURRENT,
                    ],
                    font: 'Calibri',
                    size: 15,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({ style: 'MasterInstitution', text: INSTITUTION_NAME }),
          new Paragraph({ style: 'MasterDepartment', text: departmentHeading(departmentName) }),
          new Paragraph({ style: 'MasterTitle', text: 'DEPARTMENT MASTER TIMETABLE' }),
          new Paragraph({ style: 'MasterSubtitle', text: `${periodLabel} | Current timetable` }),
          createMasterTable(data),
        ],
      },
    ],
  });

  return Packer.toBuffer(document);
}

function rowsForPersonalCell(
  rows: TimetableReportRow[],
  day: string,
  slot: (typeof standardSlots)[number],
) {
  return rows.filter((row) =>
    row.day.toLowerCase() === day.toLowerCase()
      && overlapsSlot(row, slot),
  );
}

export function personalSessionParagraphs(
  rows: TimetableReportRow[],
) {
  if (rows.length === 0) {
    return [new Paragraph({ style: 'PersonalEmpty', text: '' })];
  }

  return rows.flatMap((row, index) => {
    const department = row.departmentCode
      ?? row.departmentName
      ?? 'Department';
    const cohort = cohortCodes(row).join(' + ');
    const venue = formatVenueLabel(row.roomCode, row.roomName, 'Unallocated');
    const showDepartment = department
      && department.toUpperCase() !== 'HND'
      && row.departmentCode?.toUpperCase() !== 'HND';

    return [
      new Paragraph({
        style: 'PersonalUnit',
        spacing: { before: index === 0 ? 0 : 120, after: 15, line: 250 },
        children: [new TextRun(row.unitName)],
      }),
      new Paragraph({
        style: 'PersonalUnitCode',
        children: [new TextRun(row.unitCode)],
      }),
      new Paragraph({
        style: 'PersonalDetail',
        children: [
          new TextRun(cohort),
        ],
      }),
      ...(showDepartment
        ? [
            new Paragraph({
              style: 'PersonalDepartment',
              children: [new TextRun(department)],
            }),
          ]
        : []),
      new Paragraph({
        style: 'PersonalVenue',
        children: [
          new TextRun({ bold: true, text: 'Venue: ' }),
          new TextRun(venue),
        ],
      }),
    ];
  });
}

function createPersonalTable(group: TimetableReportGroup) {
  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      textCell({
        text: 'DAY',
        width: PERSONAL_COLUMN_WIDTHS[0],
        style: 'PersonalTableHeader',
        fill: '17365D',
      }),
      ...standardSlots.map((slot, index) => textCell({
        text: slot.label,
        width: PERSONAL_COLUMN_WIDTHS[index + 1],
        style: 'PersonalTableHeader',
        fill: '17365D',
      })),
    ],
  });

  const rows = WEEKDAYS.map((day) => new TableRow({
    cantSplit: true,
    children: [
      textCell({
        text: day.toUpperCase(),
        width: PERSONAL_COLUMN_WIDTHS[0],
        style: 'PersonalDay',
        fill: 'EAF2F8',
      }),
      ...standardSlots.map((slot, index) => new TableCell({
        width: {
          size: PERSONAL_COLUMN_WIDTHS[index + 1],
          type: WidthType.DXA,
        },
        margins: CELL_MARGINS,
        borders: cellBorders,
        verticalAlign: VerticalAlign.CENTER,
        children: personalSessionParagraphs(
          rowsForPersonalCell(group.rows, day, slot),
        ),
      })),
    ],
  }));

  return new Table({
    width: { size: PERSONAL_TABLE_WIDTH_DXA, type: WidthType.DXA },
    indent: { size: TABLE_INDENT_DXA, type: WidthType.DXA },
    columnWidths: [...PERSONAL_COLUMN_WIDTHS],
    layout: TableLayoutType.FIXED,
    margins: CELL_MARGINS,
    rows: [header, ...rows],
  });
}

function personalDepartmentLabel(group: TimetableReportGroup) {
  const labels = Array.from(new Set(
    group.rows
      .map((row) => row.departmentName ?? row.departmentCode)
      .filter((value): value is string => Boolean(value)),
  ));

  return labels.length > 0
    ? labels.join(' + ')
    : 'Assigned department';
}

export async function buildPersonalTimetablesDocx({
  data,
  periodLabel,
  generatedOn,
}: {
  data: TimetableReportsData;
  periodLabel: string;
  generatedOn: string;
}) {
  const groups = data.byTrainer.length > 0
    ? data.byTrainer
    : [{
        key: 'empty',
        label: 'No assigned trainers',
        sessionCount: 0,
        contactHours: 0,
        rows: [],
      }];

  // compact_reference_guide with a named personal_timetable_portrait
  // override: Letter portrait, 0.6-inch margins and a 10,392-DXA grid.
  const document = new Document({
    creator: INSTITUTION_NAME,
    title: `Personal Trainer Timetables - ${periodLabel}`,
    description: 'Editable institution-wide personal trainer timetables',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22, color: '111827' },
          paragraph: { spacing: { before: 0, after: 120, line: 300 } },
        },
      },
      paragraphStyles: [
        {
          id: 'PersonalInstitution',
          name: 'Personal Institution',
          basedOn: 'Normal',
          next: 'PersonalTitle',
          quickFormat: true,
          run: { font: 'Calibri', size: 28, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 50, line: 300 } },
        },
        {
          id: 'PersonalTitle',
          name: 'Personal Timetable Title',
          basedOn: 'Normal',
          next: 'PersonalTrainer',
          quickFormat: true,
          run: { font: 'Calibri', size: 26, bold: true, color: '8A001C' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 40, line: 300 } },
        },
        {
          id: 'PersonalTrainer',
          name: 'Personal Trainer Name',
          basedOn: 'Normal',
          next: 'PersonalMeta',
          quickFormat: true,
          run: { font: 'Calibri', size: 24, bold: true, color: '111827' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 35, line: 300 } },
        },
        {
          id: 'PersonalMeta',
          name: 'Personal Timetable Metadata',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 17, color: '475569' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 25, line: 260 } },
        },
        {
          id: 'PersonalTableHeader',
          name: 'Personal Table Header',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 18, bold: true, color: 'FFFFFF' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 250 } },
        },
        {
          id: 'PersonalDay',
          name: 'Personal Day',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 17, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 250 } },
        },
        {
          id: 'PersonalUnit',
          name: 'Personal Unit',
          basedOn: 'Normal',
          next: 'PersonalUnitCode',
          run: { font: 'Calibri', size: 20, bold: true, color: '0B2545' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 15, line: 250 } },
        },
        {
          id: 'PersonalUnitCode',
          name: 'Personal Unit Code',
          basedOn: 'Normal',
          next: 'PersonalDetail',
          run: { font: 'Calibri', size: 14, color: '64748B' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 30, line: 220 } },
        },
        {
          id: 'PersonalDetail',
          name: 'Personal Cohort Detail',
          basedOn: 'Normal',
          next: 'PersonalDepartment',
          run: { font: 'Calibri', size: 16, bold: true, color: '334155' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20, line: 230 } },
        },
        {
          id: 'PersonalDepartment',
          name: 'Personal Department',
          basedOn: 'Normal',
          next: 'PersonalVenue',
          run: { font: 'Calibri', size: 15, bold: true, color: '8A001C' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20, line: 230 } },
        },
        {
          id: 'PersonalVenue',
          name: 'Personal Venue',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 15, italics: true, color: '64748B' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 230 } },
        },
        {
          id: 'PersonalEmpty',
          name: 'Personal Empty Cell',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 15, color: '94A3B8' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 230 } },
        },
      ],
    },
    sections: groups.map((group, index) => ({
      properties: {
        ...(index === 0 ? {} : { type: SectionType.NEXT_PAGE }),
        page: {
          size: {
            width: PERSONAL_PAGE_WIDTH_DXA,
            height: PERSONAL_PAGE_HEIGHT_DXA,
            orientation: PageOrientation.PORTRAIT,
          },
          margin: {
            top: PERSONAL_PAGE_MARGIN_DXA,
            right: PERSONAL_PAGE_MARGIN_DXA,
            bottom: PERSONAL_PAGE_MARGIN_DXA,
            left: PERSONAL_PAGE_MARGIN_DXA,
            header: 360,
            footer: 360,
          },
        },
      },
      headers: {
        default: new Header({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  text: `Personal timetable | ${periodLabel}`,
                  font: 'Calibri',
                  size: 15,
                  color: '64748B',
                }),
              ],
            }),
          ],
        }),
      },
      footers: {
        default: new Footer({
          children: [
            new Paragraph({
              alignment: AlignmentType.CENTER,
              spacing: { before: 0, after: 0 },
              children: [
                new TextRun({
                  children: [
                    `Editable personal timetable | Generated ${generatedOn} | Page `,
                    PageNumber.CURRENT,
                  ],
                  font: 'Calibri',
                  size: 15,
                  color: '64748B',
                }),
              ],
            }),
          ],
        }),
      },
      children: [
        new Paragraph({ style: 'PersonalInstitution', text: INSTITUTION_NAME }),
        new Paragraph({ style: 'PersonalTitle', text: 'PERSONAL TRAINER TIMETABLE' }),
        new Paragraph({ style: 'PersonalTrainer', text: group.label.toUpperCase() }),
        new Paragraph({
          style: 'PersonalMeta',
          text: `${periodLabel} | ${group.contactHours} scheduled hours | Target ${group.targetHours ?? 0} hours`,
        }),
        new Paragraph({
          style: 'PersonalMeta',
          text: `Teaching departments: ${personalDepartmentLabel(group)}`,
        }),
        createPersonalTable(group),
      ],
    })),
  });

  return Packer.toBuffer(document);
}

// =====================================================================
// COHORT TIMETABLES (Clean Noticeboard Template — Landscape, 1 page/cohort)
// =====================================================================

const COHORT_PAGE_WIDTH_DXA = 12_240;
const COHORT_PAGE_HEIGHT_DXA = 15_840;
const COHORT_PAGE_MARGIN_DXA = 792; // 0.55 in
const COHORT_TABLE_WIDTH_DXA = 14_040;
const COHORT_COLUMN_WIDTHS = [1_500, 4_180, 4_180, 4_180] as const;
const COHORT_CELL_MARGINS = { top: 110, bottom: 110, left: 140, right: 140 } as const;

const cohortBorder = {
  style: BorderStyle.SINGLE,
  size: 4,
  color: 'CBD5E1',
} as const;

const cohortCellBorders = {
  top: cohortBorder,
  bottom: cohortBorder,
  left: cohortBorder,
  right: cohortBorder,
} as const;

export interface CohortDocxGroup {
  key: string;
  code: string;
  name: string;
  sessionCount: number;
  unitCount: number;
  contactHours: number;
  rows: TimetableReportRow[];
}

function roundCohortHours(minutesTotal: number) {
  return Math.round((minutesTotal / 60) * 10) / 10;
}

/**
 * Groups scheduled sessions by every participating cohort (not only the owner
 * cohort) so shared classes appear accurately on each participating cohort's
 * Word timetable.
 */
export function buildCohortGroups(
  rows: TimetableReportRow[],
  cohortFilter?: string | null,
): CohortDocxGroup[] {
  const buckets = new Map<string, {
    code: string;
    name: string;
    rowsBySession: Map<string, TimetableReportRow>;
  }>();

  for (const row of rows) {
    const participants = row.participantCohorts.length > 0
      ? row.participantCohorts
      : [{ id: row.cohort, code: row.cohort, name: row.cohort }];

    for (const participant of participants) {
      const code = participant.code || participant.name || row.cohort;
      const name = participant.name || participant.code || row.cohort;
      const key = code.trim().toLowerCase();
      const bucket = buckets.get(key) ?? {
        code,
        name,
        rowsBySession: new Map<string, TimetableReportRow>(),
      };
      bucket.rowsBySession.set(row.sessionId, row);
      buckets.set(key, bucket);
    }
  }

  const normalizedFilter = cohortFilter?.trim().toLowerCase() ?? '';

  return [...buckets.entries()]
    .map(([key, bucket]) => {
      const groupedRows = [...bucket.rowsBySession.values()].sort((left, right) => {
        if (left.daySequence !== right.daySequence) {
          return left.daySequence - right.daySequence;
        }
        return left.startsAt.localeCompare(right.startsAt);
      });
      const totalMinutes = groupedRows.reduce((sum, row) => sum + row.durationMinutes, 0);
      const uniqueUnits = new Set(groupedRows.map((row) => row.unitCode || row.unitName));

      return {
        key,
        code: bucket.code,
        name: bucket.name,
        sessionCount: groupedRows.length,
        unitCount: uniqueUnits.size,
        contactHours: roundCohortHours(totalMinutes),
        rows: groupedRows,
      };
    })
    .filter((group) => {
      if (!normalizedFilter) return true;
      return group.key === normalizedFilter
        || group.code.trim().toLowerCase() === normalizedFilter
        || group.name.trim().toLowerCase() === normalizedFilter;
    })
    .sort((left, right) => compareCohortsChronologically(left.name || left.code, right.name || right.code));
}

function cohortSessionParagraphs(
  rows: TimetableReportRow[],
  currentCohortCode: string,
) {
  if (rows.length === 0) {
    return [new Paragraph({ style: 'CohortEmpty', text: '—' })];
  }

  return rows.flatMap((row, index) => {
    const presentation = getMasterSessionPresentation(row);
    const otherCohorts = cohortCodes(row).filter(
      (code) => code.trim().toLowerCase() !== currentCohortCode.trim().toLowerCase(),
    );
    const codeLine = presentation.unitCode
      ? otherCohorts.length > 0
        ? `${presentation.unitCode}  ·  Shared with ${otherCohorts.join(', ')}`
        : presentation.unitCode
      : otherCohorts.length > 0
        ? `Shared with ${otherCohorts.join(', ')}`
        : null;

    return [
      new Paragraph({
        style: 'CohortUnit',
        spacing: { before: index === 0 ? 0 : 140, after: 20, line: 250 },
        children: [new TextRun(presentation.unitName)],
      }),
      ...(codeLine
        ? [
            new Paragraph({
              style: 'CohortUnitCode',
              children: [new TextRun(codeLine)],
            }),
          ]
        : []),
      new Paragraph({
        style: 'CohortTrainer',
        children: [
          new TextRun({ bold: true, text: 'Trainer: ' }),
          new TextRun(presentation.trainer),
        ],
      }),
      new Paragraph({
        style: 'CohortVenue',
        children: [
          new TextRun({ bold: true, text: 'Venue: ' }),
          new TextRun(presentation.venue),
        ],
      }),
    ];
  });
}

function cohortTextCell({
  text,
  width,
  style,
  fill,
}: {
  text: string;
  width: number;
  style: string;
  fill?: string;
}) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    margins: COHORT_CELL_MARGINS,
    borders: cohortCellBorders,
    verticalAlign: VerticalAlign.CENTER,
    shading: fill ? { fill, type: ShadingType.CLEAR, color: 'auto' } : undefined,
    children: [
      new Paragraph({
        style,
        alignment: AlignmentType.CENTER,
        children: [new TextRun(text)],
      }),
    ],
  });
}

function createCohortTable(group: CohortDocxGroup) {
  const header = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: [
      cohortTextCell({
        text: 'DAY',
        width: COHORT_COLUMN_WIDTHS[0],
        style: 'CohortTableHeader',
        fill: '17365D',
      }),
      ...standardSlots.map((slot, index) => cohortTextCell({
        text: slot.label.replace(' - ', ' – '),
        width: COHORT_COLUMN_WIDTHS[index + 1],
        style: 'CohortTableHeader',
        fill: '17365D',
      })),
    ],
  });

  const rows = WEEKDAYS.map((day) => new TableRow({
    cantSplit: true,
    children: [
      cohortTextCell({
        text: day.toUpperCase(),
        width: COHORT_COLUMN_WIDTHS[0],
        style: 'CohortDay',
        fill: 'EFF4F9',
      }),
      ...standardSlots.map((slot, index) => {
        const cellRows = rowsForPersonalCell(group.rows, day, slot);
        const isEmpty = cellRows.length === 0;
        return new TableCell({
          width: { size: COHORT_COLUMN_WIDTHS[index + 1], type: WidthType.DXA },
          margins: COHORT_CELL_MARGINS,
          borders: cohortCellBorders,
          verticalAlign: VerticalAlign.CENTER,
          shading: isEmpty
            ? { fill: 'F8FAFC', type: ShadingType.CLEAR, color: 'auto' }
            : undefined,
          children: cohortSessionParagraphs(cellRows, group.code),
        });
      }),
    ],
  }));

  return new Table({
    width: { size: COHORT_TABLE_WIDTH_DXA, type: WidthType.DXA },
    indent: { size: 108, type: WidthType.DXA },
    columnWidths: [...COHORT_COLUMN_WIDTHS],
    layout: TableLayoutType.FIXED,
    margins: COHORT_CELL_MARGINS,
    rows: [header, ...rows],
  });
}

export async function buildCohortTimetablesDocx({
  data,
  departmentName,
  periodLabel,
  generatedOn,
  cohortFilter,
}: {
  data: TimetableReportsData;
  departmentName: string;
  periodLabel: string;
  generatedOn: string;
  cohortFilter?: string | null;
}) {
  const matchedGroups = buildCohortGroups(data.rows, cohortFilter);
  const groups: CohortDocxGroup[] = matchedGroups.length > 0
    ? matchedGroups
    : [{
        key: 'empty',
        code: cohortFilter?.trim() || 'No scheduled cohorts',
        name: cohortFilter?.trim() || 'No scheduled cohorts',
        sessionCount: 0,
        unitCount: 0,
        contactHours: 0,
        rows: [],
      }];

  const docTitle = groups.length === 1
    ? `${groups[0].name} Class Timetable - ${periodLabel}`
    : `${departmentHeading(departmentName)} Cohort Timetables - ${periodLabel}`;

  const document = new Document({
    creator: departmentName,
    title: docTitle,
    description: 'Clean editable class / cohort timetables (one page per cohort)',
    styles: {
      default: {
        document: {
          run: { font: 'Calibri', size: 22, color: '111827' },
          paragraph: { spacing: { before: 0, after: 100, line: 280 } },
        },
      },
      paragraphStyles: [
        {
          id: 'CohortInstitution',
          name: 'Cohort Institution',
          basedOn: 'Normal',
          next: 'CohortDepartment',
          quickFormat: true,
          run: { font: 'Calibri', size: 28, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 40, line: 280 } },
        },
        {
          id: 'CohortDepartment',
          name: 'Cohort Department',
          basedOn: 'Normal',
          next: 'CohortTitle',
          quickFormat: true,
          run: { font: 'Calibri', size: 22, bold: true, color: '8A001C', allCaps: true },
          paragraph: {
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 80, line: 260 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: '8A001C', space: 6 } },
          },
        },
        {
          id: 'CohortTitle',
          name: 'Cohort Timetable Title',
          basedOn: 'Normal',
          next: 'CohortName',
          quickFormat: true,
          run: { font: 'Calibri', size: 20, bold: true, color: '475569', allCaps: true },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 100, after: 20, line: 240 } },
        },
        {
          id: 'CohortName',
          name: 'Cohort Name',
          basedOn: 'Normal',
          next: 'CohortMeta',
          quickFormat: true,
          run: { font: 'Calibri', size: 30, bold: true, color: '0B2545' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 30, line: 300 } },
        },
        {
          id: 'CohortMeta',
          name: 'Cohort Timetable Metadata',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 18, color: '475569' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 140, line: 250 } },
        },
        {
          id: 'CohortTableHeader',
          name: 'Cohort Table Header',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 19, bold: true, color: 'FFFFFF' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 250 } },
        },
        {
          id: 'CohortDay',
          name: 'Cohort Day',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 18, bold: true, color: '17365D' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 250 } },
        },
        {
          id: 'CohortUnit',
          name: 'Cohort Unit',
          basedOn: 'Normal',
          next: 'CohortUnitCode',
          run: { font: 'Calibri', size: 20, bold: true, color: '0B2545' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20, line: 250 } },
        },
        {
          id: 'CohortUnitCode',
          name: 'Cohort Unit Code',
          basedOn: 'Normal',
          next: 'CohortTrainer',
          run: { font: 'Calibri', size: 16, color: '475569' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 30, line: 220 } },
        },
        {
          id: 'CohortTrainer',
          name: 'Cohort Trainer',
          basedOn: 'Normal',
          next: 'CohortVenue',
          run: { font: 'Calibri', size: 17, color: '334155' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 20, line: 230 } },
        },
        {
          id: 'CohortVenue',
          name: 'Cohort Venue',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 16, italics: true, color: '64748B' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 230 } },
        },
        {
          id: 'CohortEmpty',
          name: 'Cohort Empty Cell',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 18, color: 'CBD5E1' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0, line: 240 } },
        },
        {
          id: 'CohortNote',
          name: 'Cohort Footer Note',
          basedOn: 'Normal',
          next: 'Normal',
          run: { font: 'Calibri', size: 16, italics: true, color: '64748B' },
          paragraph: { alignment: AlignmentType.CENTER, spacing: { before: 140, after: 0, line: 240 } },
        },
      ],
    },
    sections: groups.map((group, index) => {
      const displayTitle = group.name && group.name !== group.code
        ? `${group.name} (${group.code})`
        : group.code;

      return {
        properties: {
          ...(index === 0 ? {} : { type: SectionType.NEXT_PAGE }),
          page: {
            size: {
              width: COHORT_PAGE_WIDTH_DXA,
              height: COHORT_PAGE_HEIGHT_DXA,
              orientation: PageOrientation.LANDSCAPE,
            },
            margin: {
              top: COHORT_PAGE_MARGIN_DXA,
              right: COHORT_PAGE_MARGIN_DXA,
              bottom: COHORT_PAGE_MARGIN_DXA,
              left: COHORT_PAGE_MARGIN_DXA,
              header: 360,
              footer: 360,
            },
          },
        },
        headers: {
          default: new Header({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    text: `${departmentHeading(departmentName)}  ·  ${group.name}  ·  ${periodLabel}`,
                    font: 'Calibri',
                    size: 15,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                spacing: { before: 0, after: 0 },
                children: [
                  new TextRun({
                    children: [
                      `Cohort Timetable  ·  Generated ${generatedOn}  ·  Page `,
                      PageNumber.CURRENT,
                    ],
                    font: 'Calibri',
                    size: 15,
                    color: '64748B',
                  }),
                ],
              }),
            ],
          }),
        },
        children: [
          new Paragraph({ style: 'CohortInstitution', text: INSTITUTION_NAME }),
          new Paragraph({ style: 'CohortDepartment', text: departmentHeading(departmentName) }),
          new Paragraph({ style: 'CohortTitle', text: 'Class / Cohort Timetable' }),
          new Paragraph({ style: 'CohortName', text: displayTitle }),
          new Paragraph({
            style: 'CohortMeta',
            text: `${periodLabel}   |   ${group.unitCount} ${group.unitCount === 1 ? 'unit' : 'units'}   |   ${group.sessionCount} ${group.sessionCount === 1 ? 'session' : 'sessions'}   |   ${group.contactHours} hrs/week`,
          }),
          createCohortTable(group),
          new Paragraph({
            style: 'CohortNote',
            text: 'Note: Please arrive 10 minutes before each session. Any room or schedule adjustments will be communicated by the department.',
          }),
        ],
      };
    }),
  });

  return Packer.toBuffer(document);
}
