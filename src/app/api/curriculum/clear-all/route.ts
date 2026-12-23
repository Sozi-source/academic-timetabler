import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { requireHodAccess } from '@/features/auth/authorization';

const GENERATED_DOC_TYPES = [
  'course_outline',
  'scheme_of_work',
  'record_of_work',
  'lesson_plan',
] as const;

export async function POST() {
  try {
    await requireHodAccess();
    const admin = createAdminClient();

    // Find legacy generated teaching_documents so child workflow rows can be removed cleanly
    const { data: docs } = await admin
      .from('teaching_documents')
      .select('id')
      .in('document_type', [...GENERATED_DOC_TYPES]);
    const docIds = (docs ?? []).map((d) => d.id);

    if (docIds.length > 0) {
      await Promise.allSettled([
        admin.from('student_document_download_events').delete().in('document_id', docIds),
        admin.from('teaching_document_reviews').delete().in('document_id', docIds),
        admin.from('teaching_document_submissions').delete().in('document_id', docIds),
        admin.from('teaching_document_revisions').delete().in('document_id', docIds),
      ]);
      await admin.from('teaching_documents').delete().in('id', docIds);
    }

    // Clear legacy JSON/staging stores while preserving authoritative syllabus_* tables
    await Promise.allSettled([
      admin.from('curriculum_document_versions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_content_import_batches').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('trainer_teaching_document_versions').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_unit_mappings').delete().neq('unit_id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_weeks').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_learning_outcomes').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_references').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('curriculum_families').delete().neq('id', '00000000-0000-0000-0000-000000000000'),
      admin.from('teaching_document_templates').delete().like('storage_path', 'curriculum/%.json'),
    ]);

    return NextResponse.json({
      success: true,
      message:
        'Legacy generated teaching documents and staging batches cleared. The authoritative KNEC syllabus registry was preserved.',
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Unauthorized or error' },
      { status: 500 },
    );
  }
}
