import 'server-only';

import type { SupabaseClient } from '@supabase/supabase-js';

import type { KnecModuleCompletionSource, KnecModuleStatus } from './types';
import {
  buildUnifiedTransitionGroups,
  isSharedTransitionModuleCode,
  type TransitionLinkInfo,
  type TransitionMatchStudentInput,
} from './unification';

type Relation<T> = T | T[] | null;
function one<T>(value: Relation<T>): T | null {
  return Array.isArray(value) ? value[0] ?? null : value;
}

export interface DepartmentStudentKnecRow {
  id: string;
  admission_number: string;
  full_name: string;
  lifecycle_status: string;
  academic_phase: string;
  knec_index_number: string | null;
  kcse_index_number: string | null;
  national_id_number: string | null;
  phone_number: string | null;
  birth_certificate_entry_number: string | null;
  previous_student_id: string | null;
  programme: Relation<{ id: string; code: string; name: string }>;
  current_cohort: Relation<{
    id: string;
    name: string;
    intake_date: string | null;
    current_academic_period_number: number | null;
  }>;
  admission_cohort: Relation<{
    id: string;
    name: string;
    intake_date: string | null;
    current_academic_period_number: number | null;
  }>;
}

const PAGE_SIZE = 1000;

function isMissingPreviousStudentColumnError(message: string | undefined): boolean {
  return Boolean(message && message.includes('previous_student_id'));
}

export async function fetchDepartmentStudentsForKnec(
  admin: SupabaseClient,
  departmentId: string,
): Promise<DepartmentStudentKnecRow[]> {
  const selectWithLink = `
    id,admission_number,full_name,lifecycle_status,academic_phase,knec_index_number,
    kcse_index_number,national_id_number,phone_number,birth_certificate_entry_number,
    previous_student_id,
    programme:programmes(id,code,name),
    current_cohort:cohorts!students_current_cohort_id_fkey(id,name,intake_date,current_academic_period_number),
    admission_cohort:cohorts!students_admission_cohort_id_fkey(id,name,intake_date,current_academic_period_number)
  `;
  const selectFallback = `
    id,admission_number,full_name,lifecycle_status,academic_phase,knec_index_number,
    kcse_index_number,national_id_number,phone_number,birth_certificate_entry_number,
    programme:programmes(id,code,name),
    current_cohort:cohorts!students_current_cohort_id_fkey(id,name,intake_date,current_academic_period_number),
    admission_cohort:cohorts!students_admission_cohort_id_fkey(id,name,intake_date,current_academic_period_number)
  `;

  const runPaged = async (selectClause: string) => {
    const out: DepartmentStudentKnecRow[] = [];
    for (let from = 0; ; from += PAGE_SIZE) {
      const { data, error } = await admin
        .from('students')
        .select(selectClause)
        .eq('department_id', departmentId)
        .order('full_name', { ascending: true })
        .range(from, from + PAGE_SIZE - 1);
      if (error) {
        return { data: null as DepartmentStudentKnecRow[] | null, error };
      }
      const page = ((data ?? []) as unknown as Array<Record<string, unknown>>).map((row) => ({
        ...row,
        previous_student_id:
          typeof row.previous_student_id === 'string' ? row.previous_student_id : null,
      })) as unknown as DepartmentStudentKnecRow[];
      out.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    return { data: out, error: null };
  };

  const primary = await runPaged(selectWithLink);
  if (!primary.error && primary.data) return primary.data;
  if (isMissingPreviousStudentColumnError(primary.error?.message)) {
    const fallback = await runPaged(selectFallback);
    if (fallback.error || !fallback.data) {
      throw new Error(`Unable to load department students: ${fallback.error?.message ?? 'Unknown error'}`);
    }
    return fallback.data;
  }
  throw new Error(`Unable to load department students: ${primary.error?.message ?? 'Unknown error'}`);
}

export function toTransitionMatchInputs(
  rows: DepartmentStudentKnecRow[],
): TransitionMatchStudentInput[] {
  return rows.map((row) => {
    const prog = one(row.programme);
    return {
      id: row.id,
      admissionNumber: row.admission_number,
      fullName: row.full_name,
      programmeCode: (prog?.code ?? '').trim().toUpperCase(),
      lifecycleStatus: row.lifecycle_status,
      previousStudentId: row.previous_student_id,
      kcseIndexNumber: row.kcse_index_number,
      nationalIdNumber: row.national_id_number,
      knecIndexNumber: row.knec_index_number,
      phoneNumber: row.phone_number,
      birthCertificateEntryNumber: row.birth_certificate_entry_number,
    };
  });
}

export async function resolveUnifiedPeerForStudent(
  admin: SupabaseClient,
  departmentId: string,
  studentId: string,
): Promise<{
  link: TransitionLinkInfo | null;
  peerRow: DepartmentStudentKnecRow | null;
  sharedModuleIds: Set<string>;
}> {
  const [studentRows, { data: sharedModRows }] = await Promise.all([
    fetchDepartmentStudentsForKnec(admin, departmentId),
    admin
      .from('knec_modules')
      .select('id,module_code')
      .eq('department_id', departmentId)
      .in('module_code', ['1905/1', '1905/2']),
  ]);

  const sharedModuleIds = new Set(
    (sharedModRows ?? [])
      .filter((m) => isSharedTransitionModuleCode(String(m.module_code)))
      .map((m) => String(m.id)),
  );

  const groups = buildUnifiedTransitionGroups(toTransitionMatchInputs(studentRows));
  const link = groups.peerByStudentId.get(studentId) ?? null;
  const peerRow = link ? studentRows.find((r) => r.id === link.peerId) ?? null : null;

  return { link, peerRow, sharedModuleIds };
}

export async function persistTransitionLinkIfSupported(params: {
  admin: SupabaseClient;
  transStudentId: string;
  certStudentId: string;
}): Promise<void> {
  const { error } = await params.admin
    .from('students')
    .update({ previous_student_id: params.certStudentId })
    .eq('id', params.transStudentId)
    .is('previous_student_id', null);

  if (error && !isMissingPreviousStudentColumnError(error.message)) {
    throw new Error(`Unable to save transition link: ${error.message}`);
  }
}

export async function syncSharedTransitionUpdatesToPeer(params: {
  admin: SupabaseClient;
  departmentId: string;
  studentId: string;
  knecIndexNumber?: string | null;
  syncKnecIndex?: boolean;
  moduleUpdates?: Array<{
    moduleId: string;
    status: KnecModuleStatus;
    completionSource: KnecModuleCompletionSource;
    completedSeriesId?: string | null;
    resitPaperCodes?: string[];
    notes?: string | null;
    updatedBy?: string | null;
  }>;
}): Promise<void> {
  const { link, peerRow, sharedModuleIds } = await resolveUnifiedPeerForStudent(
    params.admin,
    params.departmentId,
    params.studentId,
  );
  if (!link || !peerRow) return;

  const nowIso = new Date().toISOString();

  await persistTransitionLinkIfSupported({
    admin: params.admin,
    transStudentId: link.transStudentId,
    certStudentId: link.certStudentId,
  });

  if (params.syncKnecIndex && params.knecIndexNumber !== undefined) {
    const trimmed = params.knecIndexNumber?.trim() || null;
    if (trimmed) {
      await params.admin
        .from('students')
        .update({ knec_index_number: trimmed })
        .eq('id', peerRow.id)
        .eq('department_id', params.departmentId);
    }
  }

  const sharedUpdates = (params.moduleUpdates ?? []).filter((u) => sharedModuleIds.has(u.moduleId));
  if (sharedUpdates.length === 0) return;

  const payload = sharedUpdates.map((u) => ({
    student_id: peerRow.id,
    module_id: u.moduleId,
    department_id: params.departmentId,
    status: u.status,
    completion_source: u.completionSource,
    ...(u.completedSeriesId !== undefined ? { completed_series_id: u.completedSeriesId } : {}),
    ...(params.knecIndexNumber !== undefined
      ? { knec_index_number: params.knecIndexNumber?.trim() || null }
      : {}),
    resit_paper_codes: u.status === 'resit' ? (u.resitPaperCodes ?? []) : [],
    notes: u.notes ?? null,
    ...(u.updatedBy ? { updated_by: u.updatedBy } : {}),
    updated_at: nowIso,
  }));

  const { error } = await params.admin
    .from('student_knec_module_statuses')
    .upsert(payload, { onConflict: 'student_id,module_id' });

  if (error) {
    throw new Error(`Unable to sync unified KNEC statuses: ${error.message}`);
  }
}
