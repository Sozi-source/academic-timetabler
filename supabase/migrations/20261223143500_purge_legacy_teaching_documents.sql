begin;

-- ============================================================================
-- Purge Legacy Generated Course Outlines, Schemes of Work & Record of Work
--
-- Approved by HOD on 2026-12-23 ahead of seeding the newly extracted verbatim
-- KNEC Diploma in Nutrition and Dietetics syllabus.
--
-- Preserves:
--   - teaching_document_templates standard institutional DOCX shells
--     (only removes any legacy tpl-tvet-* JSON-in-filename rows if present)
--   - units, unit_equivalence_groups, unit_equivalence_members
--   - teaching_allocations, scheduled_sessions, timetable_versions
--   - students, attendance, markbooks & assessments
-- ============================================================================

-- Temporarily bypass the Record of Work immutability trigger for this authorized reset
alter table public.record_of_work_entries disable trigger protect_submitted_record_of_work_trigger;

delete from public.record_of_work_entries;

alter table public.record_of_work_entries enable trigger protect_submitted_record_of_work_trigger;

-- Clean dependent workflow child rows for legacy teaching documents
delete from public.student_document_download_events
where document_id in (
  select id from public.teaching_documents
  where document_type in ('course_outline', 'scheme_of_work', 'record_of_work', 'lesson_plan')
);

delete from public.teaching_document_reviews
where document_id in (
  select id from public.teaching_documents
  where document_type in ('course_outline', 'scheme_of_work', 'record_of_work', 'lesson_plan')
);

delete from public.teaching_document_submissions
where document_id in (
  select id from public.teaching_documents
  where document_type in ('course_outline', 'scheme_of_work', 'record_of_work', 'lesson_plan')
);

delete from public.teaching_document_revisions
where document_id in (
  select id from public.teaching_documents
  where document_type in ('course_outline', 'scheme_of_work', 'record_of_work', 'lesson_plan')
);

delete from public.teaching_documents
where document_type in ('course_outline', 'scheme_of_work', 'record_of_work', 'lesson_plan');

delete from public.curriculum_document_versions;
delete from public.curriculum_content_import_batches;
delete from public.trainer_teaching_document_versions;
delete from public.curriculum_unit_mappings;
delete from public.curriculum_weeks;
delete from public.curriculum_learning_outcomes;
delete from public.curriculum_references;
delete from public.curriculum_families;

-- Guard against any legacy JSON-in-filename template rows while keeping standard DOCX shells
delete from public.teaching_document_templates
where name ~ '^(CND|DND|CHN|DHN|DNDT|CCU|DCU)\s*\d+'
   or storage_path like 'curriculum/%.json';

commit;
