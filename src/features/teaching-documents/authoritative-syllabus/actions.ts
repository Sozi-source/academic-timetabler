'use server';

import { revalidatePath } from 'next/cache';
import { requireHodAccess } from '@/features/auth/authorization';
import { createAdminClient } from '@/lib/supabase/admin';
import type { SyllabusContentItem, SyllabusSourceStatus, SyllabusSubModule } from './types';

type DbRow = Record<string, unknown>;

function str(v: unknown): string {
  return typeof v === 'string' ? v : '';
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function strArr(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => (typeof x === 'string' ? x.trim() : '')).filter(Boolean);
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

export interface SyllabusUnitDetailDTO {
  id: string;
  syllabusCode: string;
  moduleNumber: number;
  title: string;
  description: string;
  generalObjectives: string[];
  nominalHours: number;
  theoryHours: number;
  practicalHours: number;
  suggestedResources: string[];
  suggestedActivities: string[];
  suggestedEvaluationMethods: string[];
  sourcePageStart: number | null;
  sourcePageEnd: number | null;
  missingPages: number[];
  ocrPages: number[];
  sourceStatus: SyllabusSourceStatus;
  subModuleSliceActive: boolean;
  subModules: SyllabusSubModule[];
}

export async function getSyllabusUnitDetailAction(
  syllabusUnitId: string,
  subModuleCodesSlice?: string[] | null,
): Promise<{ ok: true; data: SyllabusUnitDetailDTO } | { ok: false; error: string }> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) {
    return { ok: false, error: 'Select a working department first.' };
  }

  const db = createAdminClient();
  const [{ data: unit, error: uErr }, { data: subs, error: sErr }] = await Promise.all([
    db
      .from('syllabus_units')
      .select('*')
      .eq('id', syllabusUnitId)
      .eq('department_id', profile.activeDepartmentId)
      .maybeSingle(),
    db
      .from('syllabus_sub_modules')
      .select('*')
      .eq('syllabus_unit_id', syllabusUnitId)
      .eq('department_id', profile.activeDepartmentId)
      .order('sequence', { ascending: true }),
  ]);

  if (uErr || !unit) {
    return { ok: false, error: uErr?.message || 'Syllabus unit not found.' };
  }
  if (sErr) {
    return { ok: false, error: sErr.message };
  }

  const allSubs: SyllabusSubModule[] = (subs ?? []).map((row) => {
    const r = row as DbRow;
    return {
      id: str(r.id),
      syllabusUnitId: str(r.syllabus_unit_id),
      sequence: num(r.sequence),
      code: str(r.code),
      title: str(r.title),
      theoryHours: num(r.theory_hours),
      practicalHours: num(r.practical_hours),
      totalHours: num(r.total_hours),
      competence: str(r.competence),
      theoryObjectives: strArr(r.theory_objectives),
      theoryContent: contentItems(r.theory_content),
      practicalObjectives: strArr(r.practical_objectives),
      practicalContent: contentItems(r.practical_content),
      summaryContentItems: strArr(r.summary_content_items),
    };
  });

  const hasSlice = Boolean(subModuleCodesSlice && subModuleCodesSlice.length > 0);
  const filteredSubs = hasSlice
    ? allSubs.filter((sm) => subModuleCodesSlice!.includes(sm.code))
    : allSubs;

  return {
    ok: true,
    data: {
      id: str(unit.id),
      syllabusCode: str(unit.syllabus_code),
      moduleNumber: num(unit.module_number),
      title: str(unit.title),
      description: str(unit.description),
      generalObjectives: strArr(unit.general_objectives),
      nominalHours: hasSlice
        ? filteredSubs.reduce((s, sm) => s + (sm.totalHours || sm.theoryHours + sm.practicalHours), 0)
        : num(unit.nominal_hours),
      theoryHours: hasSlice
        ? filteredSubs.reduce((s, sm) => s + sm.theoryHours, 0)
        : num(unit.theory_hours),
      practicalHours: hasSlice
        ? filteredSubs.reduce((s, sm) => s + sm.practicalHours, 0)
        : num(unit.practical_hours),
      suggestedResources: strArr(unit.suggested_resources),
      suggestedActivities: strArr(unit.suggested_activities),
      suggestedEvaluationMethods: strArr(unit.suggested_evaluation_methods),
      sourcePageStart: unit.source_page_start === null ? null : num(unit.source_page_start),
      sourcePageEnd: unit.source_page_end === null ? null : num(unit.source_page_end),
      missingPages: Array.isArray(unit.missing_pages) ? (unit.missing_pages as number[]) : [],
      ocrPages: Array.isArray(unit.ocr_pages) ? (unit.ocr_pages as number[]) : [],
      sourceStatus: toSourceStatus(unit.source_status),
      subModuleSliceActive: hasSlice,
      subModules: filteredSubs,
    },
  };
}

export async function assignUnitSyllabusLinkAction(input: {
  equivalenceGroupId: string | null;
  unitId: string | null;
  syllabusUnitId: string;
  subModuleCodesText?: string;
  notes?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requireHodAccess();
  const departmentId = profile.activeDepartmentId;
  if (!departmentId) {
    return { ok: false, error: 'Select a working department first.' };
  }
  if (!input.syllabusUnitId) {
    return { ok: false, error: 'Select a KNEC syllabus unit.' };
  }

  const targetGroupId = input.equivalenceGroupId?.trim() || null;
  const targetUnitId = targetGroupId ? null : input.unitId?.trim() || null;
  if (!targetGroupId && !targetUnitId) {
    return { ok: false, error: 'Missing target unit or equivalence group.' };
  }

  const parsedSlice = (input.subModuleCodesText ?? '')
    .split(/[\s,;]+/)
    .map((x) => x.trim())
    .filter(Boolean);
  const subModuleCodes = parsedSlice.length > 0 ? parsedSlice : null;

  const db = createAdminClient();
  const now = new Date().toISOString();

  // Confirm syllabus unit belongs to this department
  const { data: sylUnit } = await db
    .from('syllabus_units')
    .select('id')
    .eq('id', input.syllabusUnitId)
    .eq('department_id', departmentId)
    .maybeSingle();

  if (!sylUnit) {
    return { ok: false, error: 'Selected syllabus unit does not belong to this department.' };
  }

  // Upsert against existing active link for this group or standalone unit
  const matchQuery = db
    .from('unit_syllabus_links')
    .select('id')
    .eq('department_id', departmentId)
    .neq('status', 'retired');
  const { data: existing } = targetGroupId
    ? await matchQuery.eq('equivalence_group_id', targetGroupId).maybeSingle()
    : await matchQuery.eq('unit_id', targetUnitId!).maybeSingle();

  const record = {
    department_id: departmentId,
    syllabus_unit_id: input.syllabusUnitId,
    equivalence_group_id: targetGroupId,
    unit_id: targetUnitId,
    sub_module_codes: subModuleCodes,
    status: 'approved' as const,
    notes: input.notes?.trim() || 'Linked manually by HOD via Authoritative Syllabus Registry.',
    approved_by: profile.id,
    approved_at: now,
    updated_at: now,
  };

  if (existing?.id) {
    const { error } = await db
      .from('unit_syllabus_links')
      .update(record)
      .eq('id', existing.id);
    if (error) return { ok: false, error: error.message };
  } else {
    const { error } = await db.from('unit_syllabus_links').insert(record);
    if (error) return { ok: false, error: error.message };
  }

  revalidatePath('/teaching-documents/curriculum');
  return { ok: true };
}

export async function unlinkUnitSyllabusAction(
  linkId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const profile = await requireHodAccess();
  if (!profile.activeDepartmentId) {
    return { ok: false, error: 'Select a working department first.' };
  }

  const db = createAdminClient();
  const { error } = await db
    .from('unit_syllabus_links')
    .update({
      status: 'retired',
      updated_at: new Date().toISOString(),
    })
    .eq('id', linkId)
    .eq('department_id', profile.activeDepartmentId);

  if (error) return { ok: false, error: error.message };
  revalidatePath('/teaching-documents/curriculum');
  return { ok: true };
}
