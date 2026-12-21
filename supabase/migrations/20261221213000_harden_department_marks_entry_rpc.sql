-- ============================================================================
-- Migration: Harden department phased marks entry RPC
--
-- Fixes & hardens:
--   1. Ensures trainer_cat_entry_open and trainer_exam_entry_open columns exist.
--   2. Drops legacy 2-argument set_department_trainer_entry(uuid, boolean) overload
--      to eliminate PostgREST overload ambiguity.
--   3. Replaces set_department_trainer_entry(uuid, boolean, text) with strict
--      component validation, finalized-markbook exclusion, accurate
--      trainer_entry_open = (trainer_cat_entry_open or trainer_exam_entry_open)
--      synchronization, and explicit EXECUTE grants.
-- ============================================================================

alter table public.assessment_events
  add column if not exists trainer_cat_entry_open boolean not null default false;

alter table public.assessment_events
  add column if not exists trainer_exam_entry_open boolean not null default false;

-- Remove legacy 2-arg overload so PostgREST unambiguously routes RPC calls.
drop function if exists public.set_department_trainer_entry(uuid, boolean);

create or replace function public.set_department_trainer_entry(
  p_academic_period_id uuid,
  p_should_open boolean,
  p_component text default 'all'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_department_id uuid;
  v_updated_count integer := 0;
  v_target_comp text := lower(coalesce(p_component, 'all'));
  rec record;
begin
  if auth.uid() is null or not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception 'HOD access is required.' using errcode = '42501';
  end if;

  if v_target_comp not in ('cat', 'exam', 'all') then
    raise exception 'Invalid component "%". Expected cat, exam, or all.', v_target_comp using errcode = '22023';
  end if;

  select active_department_id into v_department_id
  from public.profiles
  where id = auth.uid() and is_active;

  if not found or v_department_id is null then
    raise exception 'Select an active department.' using errcode = '42501';
  end if;

  if p_should_open then
    -- Ensure all units in this department with active student registrations have a markbook ready.
    for rec in (
      select distinct sur.unit_id
      from public.student_unit_registrations sur
      join public.units u on u.id = sur.unit_id
      left join public.programmes p on p.id = u.programme_id
      where sur.academic_period_id = p_academic_period_id
        and sur.registration_status = 'registered'
        and coalesce(u.department_id, p.department_id) = v_department_id
    ) loop
      begin
        perform public.ensure_unit_markbook_ready(p_academic_period_id, rec.unit_id);
      exception when others then
        null;
      end;
    end loop;
  end if;

  -- Keep trainer_entry_open synchronized as (trainer_cat_entry_open OR trainer_exam_entry_open)
  -- and never reopen closed or exam-finalized markbooks.
  if v_target_comp = 'cat' then
    update public.assessment_events
    set trainer_cat_entry_open = p_should_open,
        trainer_entry_open = (p_should_open or coalesce(trainer_exam_entry_open, false)),
        updated_at = now()
    where department_id = v_department_id
      and academic_period_id = p_academic_period_id
      and title = 'Unit Markbook'
      and assessment_type = 'exam'
      and status <> 'closed'
      and exam_marks_finalized_at is null;
  elsif v_target_comp = 'exam' then
    update public.assessment_events
    set trainer_exam_entry_open = p_should_open,
        trainer_entry_open = (coalesce(trainer_cat_entry_open, false) or p_should_open),
        updated_at = now()
    where department_id = v_department_id
      and academic_period_id = p_academic_period_id
      and title = 'Unit Markbook'
      and assessment_type = 'exam'
      and status <> 'closed'
      and exam_marks_finalized_at is null;
  else
    update public.assessment_events
    set trainer_cat_entry_open = p_should_open,
        trainer_exam_entry_open = p_should_open,
        trainer_entry_open = p_should_open,
        updated_at = now()
    where department_id = v_department_id
      and academic_period_id = p_academic_period_id
      and title = 'Unit Markbook'
      and assessment_type = 'exam'
      and status <> 'closed'
      and exam_marks_finalized_at is null;
  end if;

  get diagnostics v_updated_count = row_count;

  -- When closing all components, re-sync rosters so late registrations are flushed.
  if not p_should_open and v_target_comp = 'all' then
    for rec in (
      select distinct ae.unit_id
      from public.assessment_events ae
      where ae.department_id = v_department_id
        and ae.academic_period_id = p_academic_period_id
        and ae.title = 'Unit Markbook'
        and ae.assessment_type = 'exam'
    ) loop
      begin
        perform public.ensure_unit_markbook_ready(p_academic_period_id, rec.unit_id);
      exception when others then
        null;
      end;
    end loop;
  end if;

  return jsonb_build_object(
    'success', true,
    'open', p_should_open,
    'component', v_target_comp,
    'updatedCount', v_updated_count
  );
end;
$$;

revoke all on function public.set_department_trainer_entry(uuid, boolean, text) from public, anon;
grant execute on function public.set_department_trainer_entry(uuid, boolean, text) to authenticated, service_role;

comment on function public.set_department_trainer_entry(uuid, boolean, text) is
  'HOD/Admin control to open or lock CAT, Exam, or all marks entry windows across active unit markbooks in the department for a period.';
