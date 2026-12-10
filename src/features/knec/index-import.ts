import type { SupabaseClient } from '@supabase/supabase-js';
import ExcelJS from 'exceljs';

import {
  fetchDepartmentStudentsForKnec,
  toTransitionMatchInputs,
} from './transition-sync';
import { buildUnifiedTransitionGroups } from './unification';

export const NUTRITION_KNEC_COURSE_FAMILIES = new Set(['1905', '2916']);

export interface ParsedKnecIndexRow {
  admissionNumber?: string;
  fullName?: string;
  gender?: 'M' | 'F';
  courseCode?: string;
  paperCodes?: string[];
  knecIndexNumber: string;
}

export interface ParsedKnecIndexImportResult {
  format: 'knec_portal_report' | 'admission_index_sheet';
  examSeriesMonth: string | null;
  examSeriesYear: number | null;
  totalExtractedRows: number;
  skippedOtherCourseRows: number;
  entries: ParsedKnecIndexRow[];
}

interface PdfTextParser {
  getText(): Promise<{ text?: string; pages?: Array<{ text: string }> }>;
  destroy?: () => Promise<void>;
}

interface PdfTextParserConstructor {
  new (options: { data: Uint8Array }): PdfTextParser;
}

function isPdfTextParserConstructor(value: unknown): value is PdfTextParserConstructor {
  return typeof value === 'function';
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') {
    if ('result' in value) return cellToString(value.result as ExcelJS.CellValue);
    if ('richText' in value && Array.isArray(value.richText)) {
      return value.richText.map((part) => part.text).join('').trim();
    }
    if ('text' in value && typeof value.text === 'string') return value.text.trim();
  }
  return String(value).trim();
}

function normalizeHeader(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function findColumnIndex(headers: string[], candidates: string[]): number {
  const normalized = headers.map(normalizeHeader);
  for (const candidate of candidates) {
    const idx = normalized.findIndex((h) => h === candidate || h.includes(candidate));
    if (idx !== -1) return idx;
  }
  return -1;
}

function splitCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function parsePaperCodesFromTokens(rawTokens: string[], courseCode?: string): string[] {
  const out: string[] = [];
  const family = (courseCode ?? '').trim();
  for (const token of rawTokens) {
    const trimmed = token.trim();
    if (!trimmed) continue;
    const match = trimmed.match(/^(?:\d{4}\/)?(\d{3})(?:-\d*)?$/);
    if (!match) continue;
    const num = match[1];
    out.push(family ? `${family}/${num}` : num);
  }
  return Array.from(new Set(out));
}

function parseExaminationHeader(rawText: string): {
  examSeriesMonth: string | null;
  examSeriesYear: number | null;
} {
  const normalized = rawText.toUpperCase();
  const yearFirst = normalized.match(
    /EXAMINATION\s*:\s*(?:TECH\s+)?(20\d{2})\s+(MARCH|JULY|NOVEMBER)/,
  );
  if (yearFirst) {
    const monthRaw = yearFirst[2];
    const month =
      monthRaw.charAt(0) + monthRaw.slice(1).toLowerCase();
    return {
      examSeriesYear: Number(yearFirst[1]),
      examSeriesMonth: month,
    };
  }

  const monthFirst = normalized.match(
    /EXAMINATION\s*:\s*(?:TECH\s+)?(MARCH|JULY|NOVEMBER)\s+(20\d{2})/,
  );
  if (monthFirst) {
    const monthRaw = monthFirst[1];
    const month =
      monthRaw.charAt(0) + monthRaw.slice(1).toLowerCase();
    return {
      examSeriesYear: Number(monthFirst[2]),
      examSeriesMonth: month,
    };
  }

  return { examSeriesMonth: null, examSeriesYear: null };
}

async function extractTextFromPdfBuffer(buffer: Uint8Array): Promise<string> {
  const pdfModule = await import('pdf-parse');
  const parserConstructor = Reflect.get(pdfModule, 'PDFParse');

  if (isPdfTextParserConstructor(parserConstructor)) {
    const parser = new parserConstructor({ data: buffer });
    try {
      const result = await parser.getText();
      if (Array.isArray(result.pages) && result.pages.length > 0) {
        return result.pages.map((p) => p.text).join('\n');
      }
      return result.text ?? '';
    } finally {
      await parser.destroy?.();
    }
  }

  const defaultFn = Reflect.get(pdfModule, 'default');
  if (typeof defaultFn === 'function') {
    const parsed = (await (defaultFn as (data: Buffer) => Promise<{ text?: string }>)(
      Buffer.from(buffer),
    )) as { text?: string };
    return parsed?.text ?? '';
  }

  throw new Error('PDF parser unavailable in runtime environment.');
}

function parseKnecPortalReportLines(
  text: string,
  allowedCourseFamilies?: Set<string> | null,
): ParsedKnecIndexImportResult {
  const meta = parseExaminationHeader(text);
  const deduped = new Map<string, ParsedKnecIndexRow>();
  let totalExtractedRows = 0;
  let skippedOtherCourseRows = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.replace(/\t+/g, ' ').trim();
    if (!line) continue;

    // Official KNEC e-Registration Coursework Marks Report line:
    // <INDEX NUMBER> <GENDER> <FULL NAME> <4-DIGIT COURSE> [PP1..PP9...]
    const match = line.match(
      /^(\d{8,14})\s+([MF])\s+(.+?)\s+(\d{4})(?:\s+(.*))?$/i,
    );
    if (!match) continue;

    const knecIndexNumber = match[1].trim();
    const gender = match[2].toUpperCase() as 'M' | 'F';
    const fullName = match[3].replace(/\s+/g, ' ').trim();
    const courseCode = match[4].trim();
    const tail = (match[5] ?? '').trim();
    const paperCodes = tail
      ? parsePaperCodesFromTokens(tail.split(/\s+/), courseCode)
      : [];

    totalExtractedRows += 1;

    if (
      allowedCourseFamilies &&
      allowedCourseFamilies.size > 0 &&
      !allowedCourseFamilies.has(courseCode)
    ) {
      skippedOtherCourseRows += 1;
      continue;
    }

    const dedupeKey = `${courseCode}:${knecIndexNumber}`;
    deduped.set(dedupeKey, {
      knecIndexNumber,
      fullName,
      gender,
      courseCode,
      paperCodes,
    });
  }

  return {
    format: 'knec_portal_report',
    examSeriesMonth: meta.examSeriesMonth,
    examSeriesYear: meta.examSeriesYear,
    totalExtractedRows,
    skippedOtherCourseRows,
    entries: Array.from(deduped.values()),
  };
}

export async function parseKnecIndexImportDocument(
  buffer: ArrayBuffer | Buffer | Uint8Array,
  filename: string,
  options?: { allowedCourseFamilies?: string[] | null },
): Promise<ParsedKnecIndexImportResult> {
  const lower = filename.toLowerCase();
  const allowedSet =
    options?.allowedCourseFamilies === null
      ? null
      : new Set(
          (options?.allowedCourseFamilies && options.allowedCourseFamilies.length > 0
            ? options.allowedCourseFamilies
            : Array.from(NUTRITION_KNEC_COURSE_FAMILIES)
          ).map((c) => c.trim()),
        );

  if (lower.endsWith('.pdf')) {
    const uint8 = Buffer.isBuffer(buffer)
      ? new Uint8Array(buffer)
      : new Uint8Array(buffer instanceof ArrayBuffer ? buffer : buffer);
    const text = await extractTextFromPdfBuffer(uint8);
    return parseKnecPortalReportLines(text, allowedSet);
  }

  const rows: string[][] = [];
  if (lower.endsWith('.csv')) {
    const text = Buffer.isBuffer(buffer)
      ? buffer.toString('utf8')
      : Buffer.from(new Uint8Array(buffer)).toString('utf8');
    for (const line of text.split(/\r?\n/)) {
      if (!line.trim()) continue;
      rows.push(splitCsvLine(line));
    }
  } else {
    const wb = new ExcelJS.Workbook();
    const nodeBuf = Buffer.isBuffer(buffer) ? buffer : Buffer.from(new Uint8Array(buffer));
    await wb.xlsx.load(nodeBuf as unknown as Parameters<typeof wb.xlsx.load>[0]);
    const ws = wb.worksheets[0];
    if (!ws) {
      return {
        format: 'admission_index_sheet',
        examSeriesMonth: null,
        examSeriesYear: null,
        totalExtractedRows: 0,
        skippedOtherCourseRows: 0,
        entries: [],
      };
    }
    for (let r = 1; r <= ws.rowCount; r += 1) {
      const row = ws.getRow(r);
      const cells = Array.from({ length: ws.columnCount }, (_, idx) =>
        cellToString(row.getCell(idx + 1).value),
      );
      if (cells.some(Boolean)) rows.push(cells);
    }
  }

  if (rows.length < 2) {
    return {
      format: 'admission_index_sheet',
      examSeriesMonth: null,
      examSeriesYear: null,
      totalExtractedRows: 0,
      skippedOtherCourseRows: 0,
      entries: [],
    };
  }

  // Check top metadata rows for Examination header (when converted from KNEC portal export)
  const metaText = rows
    .slice(0, 6)
    .map((r) => r.join(' '))
    .join('\n');
  const meta = parseExaminationHeader(metaText);

  // Detect KNEC e-Registration Report columns first: INDEX NUMBER, GENDER, FULL NAME, COURSE, PP1..PP9
  let portalHeaderIdx = -1;
  let portalIndexCol = -1;
  let portalGenderCol = -1;
  let portalNameCol = -1;
  let portalCourseCol = -1;
  let portalPaperCols: number[] = [];

  for (let i = 0; i < Math.min(rows.length, 8); i += 1) {
    const row = rows[i];
    const idxCol = findColumnIndex(row, ['indexnumber', 'indexno', 'knecindexnumber', 'knecindex']);
    const nameCol = findColumnIndex(row, ['fullname', 'candidatename', 'studentname', 'name']);
    const courseCol = findColumnIndex(row, ['course', 'coursecode', 'coursefamily']);
    if (idxCol !== -1 && nameCol !== -1) {
      portalHeaderIdx = i;
      portalIndexCol = idxCol;
      portalNameCol = nameCol;
      portalGenderCol = findColumnIndex(row, ['gender', 'sex']);
      portalCourseCol = courseCol;
      portalPaperCols = row
        .map((h, idx) => (/^PP\d+$/i.test(h.trim()) ? idx : -1))
        .filter((idx) => idx !== -1);
      break;
    }
  }

  // Detect Admission No. + KNEC Index sheet columns
  let admHeaderIdx = -1;
  let admCol = -1;
  let admIndexCol = -1;
  for (let i = 0; i < Math.min(rows.length, 6); i += 1) {
    const a = findColumnIndex(rows[i], ['admissionno', 'admissionnumber', 'admno']);
    const k = findColumnIndex(rows[i], ['knecindexnumber', 'knecindex', 'indexnumber', 'indexno']);
    if (a !== -1 && k !== -1) {
      admHeaderIdx = i;
      admCol = a;
      admIndexCol = k;
      break;
    }
  }

  // Prefer KNEC Portal structure when Admission No is absent or PP1..PP9 paper columns are present
  if (portalHeaderIdx !== -1 && (admCol === -1 || portalPaperCols.length > 0)) {
    const deduped = new Map<string, ParsedKnecIndexRow>();
    let totalExtractedRows = 0;
    let skippedOtherCourseRows = 0;

    for (let r = portalHeaderIdx + 1; r < rows.length; r += 1) {
      const row = rows[r];
      const knecIndexNumber = (row[portalIndexCol] ?? '').trim();
      const fullName = (row[portalNameCol] ?? '').replace(/\s+/g, ' ').trim();
      const admissionNumber = admCol !== -1 ? (row[admCol] ?? '').trim() : undefined;
      const genderRaw =
        portalGenderCol !== -1 ? (row[portalGenderCol] ?? '').trim().toUpperCase() : '';
      const gender = genderRaw === 'M' || genderRaw === 'F' ? genderRaw : undefined;
      const courseCode =
        portalCourseCol !== -1 ? (row[portalCourseCol] ?? '').trim() : undefined;

      if (!knecIndexNumber || (!fullName && !admissionNumber)) continue;

      totalExtractedRows += 1;
      if (
        courseCode &&
        /^\d{4}$/.test(courseCode) &&
        allowedSet &&
        allowedSet.size > 0 &&
        !allowedSet.has(courseCode)
      ) {
        skippedOtherCourseRows += 1;
        continue;
      }

      const paperTokens = portalPaperCols.map((colIdx) => row[colIdx] ?? '').filter(Boolean);
      const paperCodes = parsePaperCodesFromTokens(paperTokens, courseCode);
      const key = admissionNumber
        ? admissionNumber.toLowerCase()
        : `${courseCode ?? ''}:${knecIndexNumber}`;

      deduped.set(key, {
        ...(admissionNumber ? { admissionNumber } : {}),
        ...(fullName ? { fullName } : {}),
        ...(gender ? { gender } : {}),
        ...(courseCode ? { courseCode } : {}),
        ...(paperCodes.length > 0 ? { paperCodes } : {}),
        knecIndexNumber,
      });
    }

    return {
      format: 'knec_portal_report',
      examSeriesMonth: meta.examSeriesMonth,
      examSeriesYear: meta.examSeriesYear,
      totalExtractedRows,
      skippedOtherCourseRows,
      entries: Array.from(deduped.values()),
    };
  }

  // Headerless 2-column positional fallback: detect Admission No. (contains '/') vs Student Name
  if (admCol === -1 || admIndexCol === -1) {
    if ((rows[0]?.length ?? 0) >= 2) {
      const firstVal = (rows[0][0] ?? '').trim();
      const firstLooksLikeHeader = /name|adm|index/i.test(firstVal);
      const startRow = firstLooksLikeHeader ? 1 : 0;
      const sampleVal = (rows[startRow]?.[0] ?? '').trim();
      const isAdmissionFormat = sampleVal.includes('/');
      const deduped = new Map<string, ParsedKnecIndexRow>();
      for (let r = startRow; r < rows.length; r += 1) {
        const colA = (rows[r][0] ?? '').trim();
        const colB = (rows[r][1] ?? '').trim();
        if (!colA || !colB) continue;
        deduped.set(
          colA.toLowerCase(),
          isAdmissionFormat
            ? { admissionNumber: colA, knecIndexNumber: colB }
            : { fullName: colA, knecIndexNumber: colB },
        );
      }
      const entries = Array.from(deduped.values());
      return {
        format: isAdmissionFormat ? 'admission_index_sheet' : 'knec_portal_report',
        examSeriesMonth: meta.examSeriesMonth,
        examSeriesYear: meta.examSeriesYear,
        totalExtractedRows: entries.length,
        skippedOtherCourseRows: 0,
        entries,
      };
    }
    return {
      format: 'admission_index_sheet',
      examSeriesMonth: meta.examSeriesMonth,
      examSeriesYear: meta.examSeriesYear,
      totalExtractedRows: 0,
      skippedOtherCourseRows: 0,
      entries: [],
    };
  }

  const deduped = new Map<string, ParsedKnecIndexRow>();
  for (let r = admHeaderIdx + 1; r < rows.length; r += 1) {
    const row = rows[r];
    const admissionNumber = (row[admCol] ?? '').trim();
    const knecIndexNumber = (row[admIndexCol] ?? '').trim();
    if (!admissionNumber || !knecIndexNumber) continue;
    deduped.set(admissionNumber.toLowerCase(), {
      admissionNumber,
      knecIndexNumber,
    });
  }

  const entries = Array.from(deduped.values());
  return {
    format: 'admission_index_sheet',
    examSeriesMonth: meta.examSeriesMonth,
    examSeriesYear: meta.examSeriesYear,
    totalExtractedRows: entries.length,
    skippedOtherCourseRows: 0,
    entries,
  };
}

export async function parseKnecIndexImportFile(
  buffer: ArrayBuffer | Buffer | Uint8Array,
  filename: string,
  options?: { allowedCourseFamilies?: string[] | null },
): Promise<ParsedKnecIndexRow[]> {
  const parsed = await parseKnecIndexImportDocument(buffer, filename, options);
  return parsed.entries;
}

export function normalizeKnecCandidateNameTokens(name: string): string[] {
  return name
    .toUpperCase()
    .replace(/'/g, '')
    .replace(/[^A-Z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

function adjacentPairSignatures(tokens: string[]): string[] {
  const sigs: string[] = [];
  sigs.push([...tokens].sort().join(' '));
  for (let i = 0; i < tokens.length - 1; i += 1) {
    const merged = [
      ...tokens.slice(0, i),
      tokens[i] + tokens[i + 1],
      ...tokens.slice(i + 2),
    ];
    sigs.push(merged.sort().join(' '));
  }
  return sigs;
}

function matchesWithSingleInitial(entryTokens: string[], candidateTokens: string[]): boolean {
  if (entryTokens.length < 3 || entryTokens.length !== candidateTokens.length) {
    return false;
  }
  const candSorted = [...candidateTokens].sort();
  const entrySorted = [...entryTokens].sort();

  const unmatchedEntry: string[] = [];
  const candRemaining = [...candSorted];
  for (const tok of entrySorted) {
    const idx = candRemaining.indexOf(tok);
    if (idx !== -1) {
      candRemaining.splice(idx, 1);
    } else {
      unmatchedEntry.push(tok);
    }
  }

  if (unmatchedEntry.length === 1 && candRemaining.length === 1) {
    return (
      unmatchedEntry[0].length === 1 &&
      candRemaining[0].startsWith(unmatchedEntry[0])
    );
  }
  return false;
}

function programmeMatchesCourseCode(programmeCode: string, courseCode?: string): boolean {
  const prog = programmeCode.trim().toUpperCase();
  const course = (courseCode ?? '').trim();
  if (!course) return true;
  if (course === '2916') {
    return prog === 'DHN' || prog === 'DND' || prog === 'DHNT' || prog === 'DNDT';
  }
  if (course === '1905') {
    return prog === 'CHN' || prog === 'CND' || prog === 'DHNT' || prog === 'DNDT';
  }
  return true;
}

interface CandidateMatchRecord {
  id: string;
  admissionNumber: string;
  fullName: string;
  programmeCode: string;
  lifecycleStatus: string;
  academicPhase: string;
  tokens: string[];
  hasBookingInTargetSeries: boolean;
  hasAnyBooking: boolean;
  bookedModuleIds?: string[];
  bookedPaperCodes?: string[];
}

export interface KnecEntryMatchResolution {
  studentId: string | null;
  reason?: 'unmatched' | 'ambiguous';
}

export function resolveKnecIndexEntryMatch(
  entry: ParsedKnecIndexRow,
  candidates: CandidateMatchRecord[],
  studentIdByAdm: Map<string, string>,
): KnecEntryMatchResolution {
  if (entry.admissionNumber) {
    const direct = studentIdByAdm.get(entry.admissionNumber.trim().toLowerCase());
    if (direct) return { studentId: direct };
  }

  if (!entry.fullName) return { studentId: null, reason: 'unmatched' };
  const entryTokens = normalizeKnecCandidateNameTokens(entry.fullName);
  if (entryTokens.length === 0) return { studentId: null, reason: 'unmatched' };

  const entryKey = [...entryTokens].sort().join(' ');
  const entrySigs = new Set(adjacentPairSignatures(entryTokens));

  // Pass 1: exact token-set match
  let matched = candidates.filter((c) => [...c.tokens].sort().join(' ') === entryKey);

  // Pass 2: concatenated first/middle token match (e.g. "LUCIEMAKENA" vs "LUCIE MAKENA")
  if (matched.length === 0) {
    matched = candidates.filter((c) =>
      adjacentPairSignatures(c.tokens).some((sig) => entrySigs.has(sig)),
    );
  }

  // Pass 3: single-letter middle/first initial match (e.g. "MWANZIA D NDANU" vs "MWANZIA, DINNAR NDANU")
  if (matched.length === 0) {
    matched = candidates.filter((c) => matchesWithSingleInitial(entryTokens, c.tokens));
  }

  if (matched.length === 0) return { studentId: null, reason: 'unmatched' };
  if (matched.length === 1) {
    const only = matched[0];
    if (entry.courseCode === '2916' && !programmeMatchesCourseCode(only.programmeCode, '2916')) {
      return { studentId: null, reason: 'unmatched' };
    }
    return { studentId: only.id };
  }

  // Disambiguate when the same candidate progressed CHN -> DNDT/DHNT
  const courseFiltered = matched.filter((c) =>
    programmeMatchesCourseCode(c.programmeCode, entry.courseCode),
  );
  const pool = courseFiltered.length > 0 ? courseFiltered : matched;

  const entryPapers = new Set((entry.paperCodes ?? []).map((p) => p.trim().toUpperCase()));

  const scored = pool
    .map((c) => {
      let score = 0;
      if (c.hasBookingInTargetSeries) score += 100;
      if (entryPapers.size > 0 && (c.bookedPaperCodes?.length ?? 0) > 0) {
        const overlapCount = (c.bookedPaperCodes ?? []).filter((p) =>
          entryPapers.has(p.trim().toUpperCase()),
        ).length;
        score += overlapCount * 25;
      }
      if (programmeMatchesCourseCode(c.programmeCode, entry.courseCode)) score += 40;
      if (c.lifecycleStatus === 'active' || c.lifecycleStatus === 'admitted') score += 20;
      if (c.academicPhase === 'in_class' || c.academicPhase === 'attachment') score += 10;
      if (c.hasAnyBooking) score += 5;
      return { candidate: c, score };
    })
    .sort((a, b) => b.score - a.score);

  if (scored.length >= 2 && scored[0].score === scored[1].score) {
    return { studentId: null, reason: 'ambiguous' };
  }

  return scored[0] ? { studentId: scored[0].candidate.id } : { studentId: null, reason: 'unmatched' };
}

export function resolveStudentIdForKnecIndexEntry(
  entry: ParsedKnecIndexRow,
  candidates: CandidateMatchRecord[],
  studentIdByAdm: Map<string, string>,
): string | null {
  return resolveKnecIndexEntryMatch(entry, candidates, studentIdByAdm).studentId;
}

export interface BulkKnecIndexUpdateResult {
  totalRows: number;
  matchedStudents: number;
  updatedBookings: number;
  unmatchedAdmissionNumbers: string[];
  ambiguousCandidates: string[];
}

export async function applyBulkKnecIndexNumbers(params: {
  admin: SupabaseClient;
  departmentId: string;
  entries: ParsedKnecIndexRow[];
  seriesId?: string | null;
  onlyBookedCandidates?: boolean;
  markBookingsRegistered?: boolean;
  actorId?: string | null;
}): Promise<BulkKnecIndexUpdateResult> {
  const {
    admin,
    departmentId,
    entries,
    seriesId = null,
    onlyBookedCandidates = true,
    markBookingsRegistered = true,
    actorId = null,
  } = params;

  const [students, { data: bookingRows }, { data: bookingPaperRows }] =
    await Promise.all([
      fetchDepartmentStudentsForKnec(admin, departmentId),
      admin
        .from('student_knec_bookings')
        .select('id, student_id, series_id, booking_status, clearance_ref')
        .eq('department_id', departmentId)
        .neq('booking_status', 'cancelled'),
      admin
        .from('student_knec_booking_papers')
        .select('booking_id, student_id, series_id, module_id, paper_code, paper_status')
        .eq('department_id', departmentId)
        .neq('paper_status', 'cancelled'),
    ]);

  const transitionGroups = buildUnifiedTransitionGroups(toTransitionMatchInputs(students));

  const anyBookingSet = new Set<string>();
  const targetSeriesBookingSet = new Set<string>();
  for (const b of bookingRows ?? []) {
    const sid = String(b.student_id);
    anyBookingSet.add(sid);
    if (seriesId && seriesId !== 'all' && String(b.series_id) === seriesId) {
      targetSeriesBookingSet.add(sid);
    }
  }

  const bookedModulesByStudent = new Map<string, Set<string>>();
  const bookedPapersByStudent = new Map<string, Set<string>>();
  for (const bp of bookingPaperRows ?? []) {
    const sid = String(bp.student_id);
    if (seriesId && seriesId !== 'all' && String(bp.series_id) !== seriesId) {
      continue;
    }
    const modSet = bookedModulesByStudent.get(sid) ?? new Set<string>();
    if (bp.module_id) modSet.add(String(bp.module_id));
    bookedModulesByStudent.set(sid, modSet);

    const papSet = bookedPapersByStudent.get(sid) ?? new Set<string>();
    if (bp.paper_code) papSet.add(String(bp.paper_code));
    bookedPapersByStudent.set(sid, papSet);
  }

  const allCandidates: CandidateMatchRecord[] = [];
  for (const s of students ?? []) {
    const id = String(s.id);
    const adm = String(s.admission_number ?? '').trim();
    const fullName = String(s.full_name ?? '').trim();
    const progRel = s.programme as { code?: string } | Array<{ code?: string }> | null;
    const progCode = Array.isArray(progRel) ? (progRel[0]?.code ?? '') : (progRel?.code ?? '');
    allCandidates.push({
      id,
      admissionNumber: adm,
      fullName,
      programmeCode: progCode.trim().toUpperCase(),
      lifecycleStatus: String(s.lifecycle_status ?? ''),
      academicPhase: String(s.academic_phase ?? ''),
      tokens: normalizeKnecCandidateNameTokens(fullName),
      hasBookingInTargetSeries: targetSeriesBookingSet.has(id),
      hasAnyBooking: anyBookingSet.has(id),
      bookedModuleIds: Array.from(bookedModulesByStudent.get(id) ?? []),
      bookedPaperCodes: Array.from(bookedPapersByStudent.get(id) ?? []),
    });
  }

  const eligibleCandidates = onlyBookedCandidates
    ? allCandidates.filter((c) =>
        seriesId && seriesId !== 'all' ? c.hasBookingInTargetSeries : c.hasAnyBooking,
      )
    : allCandidates;

  const eligibleAdmMap = new Map<string, string>();
  for (const c of eligibleCandidates) {
    if (c.admissionNumber) {
      eligibleAdmMap.set(c.admissionNumber.toLowerCase(), c.id);
    }
  }

  const unmatchedAdmissionNumbers: string[] = [];
  const ambiguousCandidates: string[] = [];
  const matchedByStudent = new Map<string, { studentId: string; knecIndexNumber: string }>();

  for (const entry of entries) {
    const res = resolveKnecIndexEntryMatch(entry, eligibleCandidates, eligibleAdmMap);
    const label =
      entry.admissionNumber ??
      (entry.fullName
        ? `${entry.fullName}${entry.courseCode ? ` (${entry.courseCode})` : ''}`
        : entry.knecIndexNumber);

    if (!res.studentId) {
      if (res.reason === 'ambiguous') {
        ambiguousCandidates.push(label);
      } else {
        unmatchedAdmissionNumbers.push(label);
      }
      continue;
    }

    matchedByStudent.set(res.studentId, {
      studentId: res.studentId,
      knecIndexNumber: entry.knecIndexNumber.trim(),
    });
  }

  const matchedEntries = Array.from(matchedByStudent.values());
  if (matchedEntries.length === 0) {
    return {
      totalRows: entries.length,
      matchedStudents: 0,
      updatedBookings: 0,
      unmatchedAdmissionNumbers,
      ambiguousCandidates,
    };
  }

  const now = new Date().toISOString();
  let updatedBookings = 0;

  for (const item of matchedEntries) {
    const { error: uStuErr } = await admin
      .from('students')
      .update({ knec_index_number: item.knecIndexNumber })
      .eq('id', item.studentId)
      .eq('department_id', departmentId);

    if (uStuErr) {
      throw new Error(`Failed updating student index number: ${uStuErr.message}`);
    }

    const targetModIds = Array.from(bookedModulesByStudent.get(item.studentId) ?? []);
    let statusUpdateQuery = admin
      .from('student_knec_module_statuses')
      .update({ knec_index_number: item.knecIndexNumber, updated_at: now })
      .eq('student_id', item.studentId)
      .eq('department_id', departmentId);

    if (targetModIds.length > 0) {
      statusUpdateQuery = statusUpdateQuery.in('module_id', targetModIds);
    }

    await statusUpdateQuery;

    // Also sync KNEC index number to linked transition/certificate peer
    const peerLink = transitionGroups.peerByStudentId.get(item.studentId);
    if (peerLink) {
      await admin
        .from('students')
        .update({ knec_index_number: item.knecIndexNumber })
        .eq('id', peerLink.peerId)
        .eq('department_id', departmentId);
    }

    let bookingQuery = admin
      .from('student_knec_bookings')
      .update({
        knec_index_number: item.knecIndexNumber,
        updated_at: now,
        ...(markBookingsRegistered
          ? {
              booking_status: 'registered_knec',
              hod_cleared_at: now,
              ...(actorId ? { hod_cleared_by: actorId } : {}),
            }
          : {}),
      })
      .eq('student_id', item.studentId)
      .eq('department_id', departmentId)
      .neq('booking_status', 'cancelled');

    if (seriesId && seriesId !== 'all') {
      bookingQuery = bookingQuery.eq('series_id', seriesId);
    }

    const { data: updatedRows, error: bErr } = await bookingQuery.select('id');
    if (bErr) {
      throw new Error(`Failed updating booking KNEC index: ${bErr.message}`);
    }
    updatedBookings += updatedRows?.length ?? 0;
  }

  return {
    totalRows: entries.length,
    matchedStudents: matchedEntries.length,
    updatedBookings,
    unmatchedAdmissionNumbers,
    ambiguousCandidates,
  };
}
