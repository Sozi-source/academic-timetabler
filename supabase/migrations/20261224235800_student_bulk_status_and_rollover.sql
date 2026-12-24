-- ============================================================
-- Migration: 20261224235800_student_bulk_status_and_rollover.sql
-- Adds transactional bulk student status updates (including
-- completed, graduated, suspended, in_class, and on_attachment)
-- and atomic return-from-attachment stage rollover.
-- ============================================================

begin;

create or replace function public.batch_set_student_status(
  target_student_ids uuid[],
  target_status text,
  effective_date date default current_date,
  progression_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_ids uuid[];
  requested_count integer := 0;
  updated_count integer := 0;
  skipped_count integer := 0;
  clean_note text := nullif(left(trim(coalesce(progression_note, '')), 2000), '');
  eff_date date := coalesce(effective_date, current_date);
  active_period_id uuid;
  student_rec record;
  event_id uuid;
  target_phase public.student_academic_phase;
  student_changed boolean;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can update student statuses';
  end if;

  if target_status not in (
    'active',
    'in_class',
    'on_attachment',
    'deferred',
    'suspended',
    'dropped_out',
    'completed',
    'graduated'
  ) then
    raise exception using errcode = '22023', message = 'Invalid target status';
  end if;

  select coalesce(array_agg(distinct id), '{}'::uuid[])
  into normalized_ids
  from unnest(coalesce(target_student_ids, '{}'::uuid[])) as id
  where id is not null;

  requested_count := cardinality(normalized_ids);

  if requested_count = 0 then
    raise exception using errcode = '22023', message = 'Select at least one student';
  end if;

  select id into active_period_id
  from public.academic_periods
  where status = 'active'
  order by teaching_starts_on desc nulls last, created_at desc
  limit 1;

  for student_rec in
    select id, department_id, lifecycle_status, academic_phase
    from public.students
    where id = any(normalized_ids)
    order by id
    for update
  loop
    if not public.current_user_can_manage_department(student_rec.department_id) then
      raise exception using
        errcode = '42501',
        message = 'You do not have permission to manage one or more selected students';
    end if;

    student_changed := false;
    event_id := null;

    if target_status in ('active', 'in_class', 'on_attachment') then
      target_phase := case
        when target_status = 'on_attachment' then 'attachment'::public.student_academic_phase
        else 'in_class'::public.student_academic_phase
      end;

      if student_rec.lifecycle_status not in ('active', 'admitted') then
        event_id := public.set_student_status(student_rec.id, 'active', eff_date);
        student_changed := true;
      end if;

      if student_rec.academic_phase is distinct from target_phase
         or student_rec.lifecycle_status not in ('active', 'admitted') then
        perform public.set_student_status(
          student_rec.id,
          case when target_phase = 'attachment' then 'attachment' else 'in_class' end,
          eff_date
        );
        student_changed := true;
      end if;
    else
      if student_rec.lifecycle_status::text is distinct from target_status then
        event_id := public.set_student_status(student_rec.id, target_status, eff_date);
        student_changed := true;
      end if;
    end if;

    if event_id is not null then
      update public.student_lifecycle_events
      set academic_period_id = coalesce(academic_period_id, active_period_id),
          notes = coalesce(clean_note, notes)
      where id = event_id;
    end if;

    if student_changed then
      updated_count := updated_count + 1;
    else
      skipped_count := skipped_count + 1;
    end if;
  end loop;

  skipped_count := skipped_count + greatest(requested_count - updated_count - skipped_count, 0);

  return jsonb_build_object(
    'requested_count', requested_count,
    'updated_count', updated_count,
    'skipped_count', skipped_count,
    'target_status', target_status
  );
end;
$$;

revoke all on function public.batch_set_student_status(uuid[], text, date, text) from public, anon;
grant execute on function public.batch_set_student_status(uuid[], text, date, text) to authenticated;

comment on function public.batch_set_student_status(uuid[], text, date, text) is
  'Transactionally updates lifecycle or operational status for multiple selected students in the HOD working department without overwriting academic_phase on non-active lifecycle statuses.';

create or replace function public.rollover_return_from_attachment(
  target_student_ids uuid[],
  effective_date date default current_date,
  progression_note text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_ids uuid[];
  requested_count integer := 0;
  returned_count integer := 0;
  stage_advanced_count integer := 0;
  skipped_count integer := 0;
  clean_note text := nullif(left(trim(coalesce(progression_note, '')), 500), '');
  eff_date date := coalesce(effective_date, current_date);
  student_rec record;
  next_stage_id uuid;
begin
  if auth.uid() is null then
    raise exception using errcode = '42501', message = 'Authentication is required';
  end if;

  if not public.current_user_has_role(array['hod', 'system_admin']::public.app_role[]) then
    raise exception using
      errcode = '42501',
      message = 'Only an HOD or system administrator can roll over students';
  end if;

  select coalesce(array_agg(distinct id), '{}'::uuid[])
  into normalized_ids
  from unnest(coalesce(target_student_ids, '{}'::uuid[])) as id
  where id is not null;

  requested_count := cardinality(normalized_ids);

  if requested_count = 0 then
    raise exception using errcode = '22023', message = 'Select at least one student';
  end if;

  for student_rec in
    select
      s.id,
      s.department_id,
      s.programme_id,
      s.current_cohort_id,
      s.current_stage_id,
      s.lifecycle_status,
      s.academic_phase,
      ps.sequence_number
    from public.students s
    left join public.programme_stages ps on ps.id = s.current_stage_id
    where s.id = any(normalized_ids)
    order by s.id
    for update of s
  loop
    if not public.current_user_can_manage_department(student_rec.department_id) then
      raise exception using
        errcode = '42501',
        message = 'You do not have permission to manage one or more selected students';
    end if;

    if student_rec.lifecycle_status not in ('admitted', 'active')
       or student_rec.academic_phase is distinct from 'attachment'::public.student_academic_phase then
      skipped_count := skipped_count + 1;
      continue;
    end if;

    next_stage_id := null;
    if student_rec.current_stage_id is not null and student_rec.sequence_number is not null then
      select candidate.id
      into next_stage_id
      from public.programme_stages candidate
      where candidate.programme_id = student_rec.programme_id
        and candidate.is_active = true
        and candidate.sequence_number = student_rec.sequence_number + 1
      limit 1;
    end if;

    update public.students
    set academic_phase = 'in_class'::public.student_academic_phase,
        current_stage_id = coalesce(next_stage_id, current_stage_id),
        updated_by = auth.uid(),
        updated_at = now()
    where id = student_rec.id;

    if next_stage_id is not null and next_stage_id <> student_rec.current_stage_id then
      insert into public.student_stage_progression_events (
        department_id,
        student_id,
        programme_id,
        cohort_id,
        from_stage_id,
        to_stage_id,
        changed_by,
        note
      ) values (
        student_rec.department_id,
        student_rec.id,
        student_rec.programme_id,
        student_rec.current_cohort_id,
        student_rec.current_stage_id,
        next_stage_id,
        auth.uid(),
        coalesce(clean_note, 'Returned from attachment during semester rollover on ' || eff_date::text)
      );
      stage_advanced_count := stage_advanced_count + 1;
    end if;

    returned_count := returned_count + 1;
  end loop;

  skipped_count := skipped_count + greatest(requested_count - returned_count - skipped_count, 0);

  return jsonb_build_object(
    'requested_count', requested_count,
    'returned_count', returned_count,
    'stage_advanced_count', stage_advanced_count,
    'skipped_count', skipped_count
  );
end;
$$;

revoke all on function public.rollover_return_from_attachment(uuid[], date, text) from public, anon;
grant execute on function public.rollover_return_from_attachment(uuid[], date, text) to authenticated;

comment on function public.rollover_return_from_attachment(uuid[], date, text) is
  'Returns selected active students from attachment to in_class and advances them to the next active programme stage when available.';

commit;
