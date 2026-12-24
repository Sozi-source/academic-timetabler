-- ============================================================
-- Migration: 20261225012600_populate_jan_apr_27_full_rollover.sql
-- Completes JAN-APR-27 student_period_statuses from SEP-DEC-26:
-- - Preserves all existing JAN-APR-27 rows (36 On Attachment,
--   93 Completed) via ON CONFLICT DO NOTHING.
-- - Carries forward all remaining SEP-DEC-26 students EXCEPT
--   dropped_out (keeps SEP-DEC-26 snapshot untouched):
--     * CHN-JAN-MAR-2025 active students -> completed (awaiting_graduation)
--     * All other active/admitted -> carried forward as-is (in_class or attachment)
--     * deferred -> deferred / deferred
--     * suspended -> suspended / in_class
--     * graduated -> graduated / graduated
--     * completed -> completed / awaiting_graduation
--
-- Resulting JAN-APR-27 totals (expected):
--   In Class 158 | On Attachment 39 | Deferred 13 | Suspended 1
--   Completed 104 | Graduated 49 | Dropped Out 0 | Total 364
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
    sep.department_id,
    v_jan_id,
    sep.student_id,
    case
      when sep.lifecycle_status in ('admitted', 'active') and c.code = 'CHN-JAN-MAR-2025'
        then 'completed'::public.student_lifecycle_status
      else sep.lifecycle_status
    end,
    case
      when sep.lifecycle_status in ('admitted', 'active') and c.code = 'CHN-JAN-MAR-2025'
        then 'awaiting_graduation'::public.student_academic_phase
      when sep.lifecycle_status = 'deferred'
        then 'deferred'::public.student_academic_phase
      when sep.lifecycle_status = 'graduated'
        then 'graduated'::public.student_academic_phase
      when sep.lifecycle_status = 'completed'
        then 'awaiting_graduation'::public.student_academic_phase
      else sep.academic_phase
    end,
    sep.current_stage_id,
    'rollover',
    now()
  from public.student_period_statuses sep
  join public.students s on s.id = sep.student_id
  left join public.cohorts c on c.id = s.current_cohort_id
  where sep.academic_period_id = v_sep_id
    and sep.lifecycle_status in ('admitted', 'active', 'deferred', 'suspended', 'completed', 'graduated')
  on conflict (student_id, academic_period_id) do nothing;
end $$;

commit;
