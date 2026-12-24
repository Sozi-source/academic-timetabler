-- ============================================================
-- Migration: 20261225011300_carry_forward_completed_on_period_init.sql
-- Updates initialize_student_period_statuses so both `completed`
-- (awaiting graduation) and `graduated` carry forward cumulatively
-- by default alongside admitted, active, deferred, and suspended.
-- Only dropped_out remains opt-in (include_historical).
--
-- Also idempotently backfills SEP-DEC-26 completed (77) and
-- graduated (49) rows into JAN-APR-27 without overwriting existing
-- JAN-APR-27 rows (giving 77 + 16 = 93 completed, 49 graduated).
-- ============================================================

begin;

create or replace function public.initialize_student_period_statuses(
  target_academic_period_id uuid,
  source_academic_period_id uuid default null,
  include_historical boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_department_id uuid;
  v_target_status text;
  v_source_id uuid;
  v_inserted_count integer := 0;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can initialize semester student statuses';
  end if;

  v_department_id := public.current_user_primary_department_id();
  if v_department_id is null or not public.current_user_can_manage_department(v_department_id) then
    raise exception using errcode = '42501', message = 'Select an authorized working department';
  end if;

  select status::text into v_target_status
  from public.academic_periods
  where id = target_academic_period_id;

  if v_target_status is null then
    raise exception using errcode = 'P0002', message = 'Academic period not found';
  end if;

  if v_target_status = 'archived' then
    raise exception using errcode = '22023', message = 'Cannot initialize statuses for an archived period';
  end if;

  v_source_id := source_academic_period_id;
  if v_source_id is null then
    select id into v_source_id
    from public.academic_periods
    where status = 'active'
      and id <> target_academic_period_id
    order by starts_on desc nulls last, created_at desc
    limit 1;
  end if;

  if v_source_id is not null and exists (
    select 1
    from public.student_period_statuses sps
    where sps.academic_period_id = v_source_id
      and sps.department_id = v_department_id
  ) then
    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by
    )
    select
      sps.department_id,
      target_academic_period_id,
      sps.student_id,
      sps.lifecycle_status,
      sps.academic_phase,
      sps.current_stage_id,
      'rollover',
      auth.uid()
    from public.student_period_statuses sps
    where sps.academic_period_id = v_source_id
      and sps.department_id = v_department_id
      and (
        include_historical
        or sps.lifecycle_status in ('admitted', 'active', 'deferred', 'suspended', 'completed', 'graduated')
      )
    on conflict (student_id, academic_period_id) do nothing;
  else
    insert into public.student_period_statuses (
      department_id,
      academic_period_id,
      student_id,
      lifecycle_status,
      academic_phase,
      current_stage_id,
      source,
      updated_by
    )
    select
      s.department_id,
      target_academic_period_id,
      s.id,
      s.lifecycle_status,
      s.academic_phase,
      s.current_stage_id,
      'rollover',
      auth.uid()
    from public.students s
    where s.department_id = v_department_id
      and (
        include_historical
        or s.lifecycle_status in ('admitted', 'active', 'deferred', 'suspended', 'completed', 'graduated')
      )
    on conflict (student_id, academic_period_id) do nothing;
  end if;

  get diagnostics v_inserted_count = row_count;

  return jsonb_build_object(
    'inserted_count', v_inserted_count,
    'target_academic_period_id', target_academic_period_id,
    'source_academic_period_id', v_source_id,
    'include_historical', include_historical
  );
end;
$$;

revoke all on function public.initialize_student_period_statuses(uuid, uuid, boolean) from public, anon;
grant execute on function public.initialize_student_period_statuses(uuid, uuid, boolean) to authenticated;

-- Idempotently carry forward SEP-DEC-26 completed and graduated students into JAN-APR-27.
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

  if exists (
    select 1
    from public.student_period_statuses
    where academic_period_id = v_jan_id
  ) then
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
      sep.lifecycle_status,
      sep.academic_phase,
      sep.current_stage_id,
      'rollover',
      now()
    from public.student_period_statuses sep
    where sep.academic_period_id = v_sep_id
      and sep.lifecycle_status in ('completed', 'graduated')
    on conflict (student_id, academic_period_id) do nothing;
  end if;
end $$;

commit;
