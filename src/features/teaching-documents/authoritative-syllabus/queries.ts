import 'server-only';

import { cache } from 'react';
import { createAdminClient } from '@/lib/supabase/admin';
import type {
  AuthoritativeUnitLinkRow,
  ResolvedUnitSyllabus,
  SyllabusContentItem,
  SyllabusLookupResult,
  SyllabusSourceStatus,
  SyllabusSubModule,
} from './types';

type DbRow = Record<string, unknown>;

function str(v: unknown, fallback = ''): string {
  return typeof v === 'string' ? v : fallback;
}

function num(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function strArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => (typeof x === 'string' ? x.trim() : ''))
    .filter(Boolean);
}

function numArr(v: unknown): number[] {
  if (!Array.isArray(v)) return [];
  return v
    .map((x) => Number(x))
    .filter((n) => Number.isFinite(n));
}

function contentItems(v: unknown): SyllabusContentItem[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((item): item is DbRow => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      code: str(item.code),
      heading: str(item.heading),
      details: strArr(item.details),
    }));
}

function toSourceStatus(v: unknown): SyllabusSourceStatus {
  if (
    v === 'complete' ||
    v === 'incomplete_source' ||
    v === 'ocr_verify_required' ||
    v === 'pending_syllabus_source' ||
    v === 'non_teaching'
  ) {
    return v;
  }
  return 'pending_syllabus_source';
}

function isNonTeachingUnit(category: unknown, name?: string | null): boolean {
  const cat = str(category).trim().toLowerCase();
  if (cat === 'clinical') return true;
  return Boolean(name && /^clinical\s+rotation\b/i.test(name.trim()));
}

function mapSubModule(row: DbRow): SyllabusSubModule {
  return {
    id: str(row.id),
    syllabusUnitId: str(row.syllabus_unit_id),
    sequence: num(row.sequence, 1),
    code: str(row.code),
    title: str(row.title),
    theoryHours: num(row.theory_hours),
    practicalHours: num(row.practical_hours),
    totalHours: num(row.total_hours),
    competence: str(row.competence),
    theoryObjectives: strArr(row.theory_objectives),
    theoryContent: contentItems(row.theory_content),
    practicalObjectives: strArr(row.practical_objectives),
    practicalContent: contentItems(row.practical_content),
    summaryContentItems: strArr(row.summary_content_items),
  };
}

/**
 * Single authoritative lookup: resolves a unit strictly through explicit
 * `unit_syllabus_links` (direct unit_id first, then HOD-approved
 * `unit_equivalence_members` -> `equivalence_group_id`).
 *
 * ZERO fuzzy string matching. ZERO fallback to legacy JSON libraries or
 * hardcoded TypeScript curriculum files.
 */
export const getAuthoritativeSyllabusForUnitId = cache(
  async (unitId: string): Promise<SyllabusLookupResult> => {
    const db = createAdminClient();

    const { data: unitRow } = await db
      .from('units')
      .select('id, code, name, category')
      .eq('id', unitId)
      .maybeSingle();

    if (!unitRow) {
      return {
        unitId,
        unitCode: '',
        unitName: '',
        syllabus: null,
        status: 'pending_syllabus_source',
        reason: 'Unit was not found.',
      };
    }

    if (isNonTeachingUnit(unitRow.category, unitRow.name)) {
      return {
        unitId: unitRow.id,
        unitCode: unitRow.code,
        unitName: unitRow.name,
        syllabus: null,
        status: 'non_teaching',
        reason: `${unitRow.code} (${unitRow.name}) is a non-teaching clinical rotation unit and does not require a curriculum, Course Outline, or Scheme of Work.`,
      };
    }

    // 1. Check direct unit link first
    let linkRow: DbRow | null = null;
    let linkMode: 'direct_unit' | 'equivalence_group' = 'direct_unit';
    let equivalenceGroupName: string | null = null;

    const { data: directLink } = await db
      .from('unit_syllabus_links')
      .select('id, syllabus_unit_id, sub_module_codes, status')
      .eq('unit_id', unitId)
      .eq('status', 'approved')
      .maybeSingle();

    if (directLink) {
      linkRow = directLink as DbRow;
      linkMode = 'direct_unit';
    } else {
      // 2. Check HOD-approved equivalence group membership (shared Certificate <-> Diploma)
      const { data: eqMember } = await db
        .from('unit_equivalence_members')
        .select('equivalence_group_id')
        .eq('unit_id', unitId)
        .eq('status', 'approved')
        .maybeSingle();

      if (eqMember?.equivalence_group_id) {
        const [{ data: groupLink }, { data: groupMeta }] = await Promise.all([
          db
            .from('unit_syllabus_links')
            .select('id, syllabus_unit_id, sub_module_codes, status')
            .eq('equivalence_group_id', eqMember.equivalence_group_id)
            .eq('status', 'approved')
            .maybeSingle(),
          db
            .from('unit_equivalence_groups')
            .select('canonical_name')
            .eq('id', eqMember.equivalence_group_id)
            .maybeSingle(),
        ]);

        if (groupLink) {
          linkRow = groupLink as DbRow;
          linkMode = 'equivalence_group';
          equivalenceGroupName = groupMeta?.canonical_name ?? null;
        }
      }
    }

    if (!linkRow) {
      return {
        unitId: unitRow.id,
        unitCode: unitRow.code,
        unitName: unitRow.name,
        syllabus: null,
        status: 'pending_syllabus_source',
        reason: `${unitRow.code} (${unitRow.name}) is not yet linked to an approved KNEC syllabus unit. Link it under Curriculum Registry or upload its curriculum document.`,
      };
    }

    const syllabusUnitId = str(linkRow.syllabus_unit_id);
    const sliceCodes = Array.isArray(linkRow.sub_module_codes)
      ? (linkRow.sub_module_codes as string[]).filter(Boolean)
      : null;

    const [{ data: sylUnit }, { data: subModRows }] = await Promise.all([
      db
        .from('syllabus_units')
        .select('*')
        .eq('id', syllabusUnitId)
        .maybeSingle(),
      db
        .from('syllabus_sub_modules')
        .select('*')
        .eq('syllabus_unit_id', syllabusUnitId)
        .order('sequence', { ascending: true }),
    ]);

    if (!sylUnit) {
      return {
        unitId: unitRow.id,
        unitCode: unitRow.code,
        unitName: unitRow.name,
        syllabus: null,
        status: 'pending_syllabus_source',
        reason: `Linked syllabus unit (${syllabusUnitId}) could not be loaded.`,
      };
    }

    const { data: sylDoc } = await db
      .from('syllabus_documents')
      .select('id, name, examining_body, version_number')
      .eq('id', sylUnit.syllabus_document_id)
      .maybeSingle();

    const allSubModules = (subModRows ?? []).map((r) => mapSubModule(r as DbRow));
    const slicedSubModules = sliceCodes && sliceCodes.length > 0
      ? allSubModules.filter((sm) => sliceCodes.includes(sm.code))
      : allSubModules;

    const effectiveTheory = sliceCodes && sliceCodes.length > 0
      ? slicedSubModules.reduce((s, sm) => s + sm.theoryHours, 0)
      : num(sylUnit.theory_hours);
    const effectivePractical = sliceCodes && sliceCodes.length > 0
      ? slicedSubModules.reduce((s, sm) => s + sm.practicalHours, 0)
      : num(sylUnit.practical_hours);
    const effectiveNominal = sliceCodes && sliceCodes.length > 0
      ? slicedSubModules.reduce((s, sm) => s + (sm.totalHours || sm.theoryHours + sm.practicalHours), 0)
      : num(sylUnit.nominal_hours);

    const syllabus: ResolvedUnitSyllabus = {
      syllabusDocumentId: str(sylUnit.syllabus_document_id),
      syllabusDocumentName: sylDoc?.name ?? 'KNEC Approved Curriculum',
      examiningBody: sylDoc?.examining_body ?? 'KNEC',
      syllabusVersionNumber: num(sylDoc?.version_number, 1),
      syllabusUnitId: str(sylUnit.id),
      syllabusCode: str(sylUnit.syllabus_code),
      moduleNumber: num(sylUnit.module_number, 1),
      title: str(sylUnit.title),
      description: str(sylUnit.description),
      generalObjectives: strArr(sylUnit.general_objectives),
      nominalHours: effectiveNominal,
      theoryHours: effectiveTheory,
      practicalHours: effectivePractical,
      suggestedResources: strArr(sylUnit.suggested_resources),
      suggestedActivities: strArr(sylUnit.suggested_activities),
      suggestedEvaluationMethods: strArr(sylUnit.suggested_evaluation_methods),
      sourcePageStart: sylUnit.source_page_start === null ? null : num(sylUnit.source_page_start),
      sourcePageEnd: sylUnit.source_page_end === null ? null : num(sylUnit.source_page_end),
      missingPages: numArr(sylUnit.missing_pages),
      ocrPages: numArr(sylUnit.ocr_pages),
      sourceStatus: toSourceStatus(sylUnit.source_status),
      linkId: str(linkRow.id),
      linkMode,
      equivalenceGroupName,
      subModuleCodesSlice: sliceCodes,
      subModules: slicedSubModules,
    };

    return {
      unitId: unitRow.id,
      unitCode: unitRow.code,
      unitName: unitRow.name,
      syllabus,
      status: 'linked',
      reason: null,
    };
  },
);

/**
 * Convenience lookup by teaching allocation ID.
 */
export const getAuthoritativeSyllabusForAllocation = cache(
  async (allocationId: string): Promise<SyllabusLookupResult> => {
    const db = createAdminClient();
    const { data: alloc } = await db
      .from('teaching_allocations')
      .select('unit_id')
      .eq('id', allocationId)
      .maybeSingle();

    if (!alloc?.unit_id) {
      return {
        unitId: '',
        unitCode: '',
        unitName: '',
        syllabus: null,
        status: 'pending_syllabus_source',
        reason: 'Teaching allocation was not found.',
      };
    }

    return getAuthoritativeSyllabusForUnitId(alloc.unit_id);
  },
);

/**
 * Department-scoped overview of every active unit and its explicit syllabus link
 * status — powers the HOD syllabus linkage & harmonization audit view.
 */
export async function listDepartmentUnitSyllabusLinks(
  departmentId: string,
): Promise<{
  rows: AuthoritativeUnitLinkRow[];
  syllabusUnits: Array<{ id: string; syllabusCode: string; title: string; moduleNumber: number; sourceStatus: SyllabusSourceStatus }>;
}> {
  const db = createAdminClient();

  const [
    { data: units },
    { data: progs },
    { data: eqMembers },
    { data: eqGroups },
    { data: links },
    { data: sylUnits },
  ] = await Promise.all([
    db.from('units').select('id, code, name, category, programme_id').eq('department_id', departmentId).eq('is_active', true).order('code'),
    db.from('programmes').select('id, code').eq('department_id', departmentId),
    db.from('unit_equivalence_members').select('unit_id, equivalence_group_id').eq('status', 'approved'),
    db.from('unit_equivalence_groups').select('id, canonical_name').eq('status', 'active'),
    db.from('unit_syllabus_links').select('*').eq('department_id', departmentId).neq('status', 'retired'),
    db.from('syllabus_units').select('id, syllabus_code, title, module_number, source_status, missing_pages, ocr_pages').eq('department_id', departmentId).order('module_number').order('syllabus_code'),
  ]);

  const progMap = new Map((progs ?? []).map((p) => [p.id, p.code]));
  const eqMemberMap = new Map((eqMembers ?? []).map((m) => [m.unit_id, m.equivalence_group_id]));
  const eqGroupMap = new Map((eqGroups ?? []).map((g) => [g.id, g.canonical_name]));
  const sylMap = new Map((sylUnits ?? []).map((s) => [s.id, s]));

  const directLinkMap = new Map<string, DbRow>();
  const groupLinkMap = new Map<string, DbRow>();
  for (const l of links ?? []) {
    if (l.unit_id) directLinkMap.set(l.unit_id, l as DbRow);
    if (l.equivalence_group_id) groupLinkMap.set(l.equivalence_group_id, l as DbRow);
  }

  const rows: AuthoritativeUnitLinkRow[] = (units ?? []).map((u) => {
    const groupId = eqMemberMap.get(u.id) ?? null;
    const direct = directLinkMap.get(u.id) ?? null;
    const viaGroup = groupId ? groupLinkMap.get(groupId) ?? null : null;
    const activeLink = direct ?? viaGroup;
    const nonTeaching = isNonTeachingUnit(u.category, u.name);
    const syl = activeLink ? sylMap.get(str(activeLink.syllabus_unit_id)) : undefined;

    return {
      unitId: u.id,
      unitCode: u.code,
      unitName: u.name,
      programmeCode: progMap.get(u.programme_id) ?? '',
      equivalenceGroupId: groupId,
      equivalenceGroupName: groupId ? eqGroupMap.get(groupId) ?? null : null,
      linkId: activeLink ? str(activeLink.id) : null,
      linkMode: direct ? 'direct_unit' : viaGroup ? 'equivalence_group' : null,
      syllabusUnitId: syl ? syl.id : null,
      syllabusCode: syl ? syl.syllabus_code : null,
      syllabusTitle: syl ? syl.title : null,
      sourceStatus: nonTeaching
        ? 'non_teaching'
        : syl
          ? toSourceStatus(syl.source_status)
          : 'pending_syllabus_source',
      missingPages: syl ? numArr(syl.missing_pages) : [],
      ocrPages: syl ? numArr(syl.ocr_pages) : [],
      subModuleCodesSlice: activeLink && Array.isArray(activeLink.sub_module_codes)
        ? (activeLink.sub_module_codes as string[])
        : null,
    };
  });

  return {
    rows,
    syllabusUnits: (sylUnits ?? []).map((s) => ({
      id: s.id,
      syllabusCode: s.syllabus_code,
      title: s.title,
      moduleNumber: s.module_number,
      sourceStatus: toSourceStatus(s.source_status),
    })),
  };
}
