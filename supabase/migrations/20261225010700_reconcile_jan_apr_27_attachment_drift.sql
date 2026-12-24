-- ============================================================
-- Migration: 20261225010700_reconcile_jan_apr_27_attachment_drift.sql
-- Moves the 36 attachment transitions written directly to
-- public.students (while SEP-DEC-26 was active and JAN-APR-27
-- was planned) into JAN-APR-27's student_period_statuses, and
-- restores public.students back to SEP-DEC-26's snapshot so
-- SEP-DEC-26 (205 In Class / 19 On Attachment) stays intact.
-- Idempotent: safe to re-run.
-- ============================================================

begin;

do $$
declare
  v_sep_id uuid;
  v_jan_id uuid;
begin
  select id into v_sep_id
  from public.academic_periods
  where code = 'SEP-DEC-26'
    and status = 'active'
  limit 1;

  select id into v_jan_id
  from public.academic_periods
  where code = 'JAN-APR-27'
    and status = 'planned'
  limit 1;

  if v_sep_id is null or v_jan_id is null then
    return;
  end if;

  -- 1. Preserve the 36 attachment selections inside JAN-APR-27's snapshot.
  insert into public.student_period_statuses (
    department_id,
    academic_period_id,
    student_id,
    lifecycle_status,
    academic_phase,
    current_stage_id,
    source,
    updated_at
  )
  select
    s.department_id,
    v_jan_id,
    s.id,
    s.lifecycle_status,
    s.academic_phase,
    s.current_stage_id,
    'rollover',
    now()
  from public.students s
  join public.student_period_statuses sep
    on sep.student_id = s.id
   and sep.academic_period_id = v_sep_id
  where s.academic_phase = 'attachment'
    and sep.academic_phase = 'in_class'
  on conflict (student_id, academic_period_id) do update
    set lifecycle_status = excluded.lifecycle_status,
        academic_phase = excluded.academic_phase,
        current_stage_id = excluded.current_stage_id,
        source = 'rollover',
        updated_at = now();

  -- 2. Restore live public.students rows for those 36 students back to SEP-DEC-26.
  update public.students s
  set lifecycle_status = sep.lifecycle_status,
      academic_phase = sep.academic_phase,
      current_stage_id = sep.current_stage_id,
      updated_at = now()
  from public.student_period_statuses sep
  where sep.student_id = s.id
    and sep.academic_period_id = v_sep_id
    and s.academic_phase = 'attachment'
    and sep.academic_phase = 'in_class';
end $$;

commit;
