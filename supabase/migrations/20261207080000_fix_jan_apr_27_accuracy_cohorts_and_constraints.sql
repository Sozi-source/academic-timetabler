-- ============================================================
-- Migration: Fix JAN-APR-27 timetable accuracy, exclude completed
--            cohorts from active timetabling, and remove
--            hardcoded session locks / pins / Clinical Rotation rules.
-- ============================================================


-- 1. Mark cohorts whose expected_completion_date predates JAN-APR-27
--    (2027-01-04) as completed and unavailable for new timetabling.
update public.cohorts
set status = 'completed'::public.cohort_status,
    is_timetable_available = false,
    updated_at = now()
where status = 'active'::public.cohort_status
  and expected_completion_date < date '2027-01-04';

-- 2. Remove stale pre-period empty open attendance shells in JAN-APR-27
--    (dated Nov/Dec 2026 with zero class_attendance_entries) that falsely
--    flagged 4 draft sessions as attendance-protected and caused deletion.
delete from public.class_sessions cs
using public.academic_periods ap
where cs.academic_period_id = ap.id
  and ap.code = 'JAN-APR-27'
  and cs.status = 'open'
  and cs.session_date < ap.starts_on
  and not exists (
    select 1
    from public.class_attendance_entries cae
    where cae.class_session_id = cs.id
  );

-- 3. Remove hardcoded Clinical Rotation full-day trigger so all units use
--    configured offering/allocation durations and scheduling flexibility.
drop trigger if exists unit_offerings_standardize_clinical_rotation
on public.unit_offerings;
drop function if exists public.standardize_clinical_rotation_offering();

-- 4. Remove hardcoded day/time pins and session locks added to JAN-APR-27
--    so the generator and editor can schedule without fixed slot lock-in,
--    and backfill participant_cohort_ids on any session missing it.
do $$
declare
  v_jan_period_id uuid := '5e16a453-5977-435d-890e-57abbfc2e52e'::uuid;
begin
  if exists (select 1 from public.academic_periods where id = v_jan_period_id) then
    update public.teaching_allocations
    set fixed_working_day_id = null,
        fixed_working_day_ids = '{}'::uuid[],
        fixed_time_slot_ids = '{}'::uuid[],
        fixed_end_time_slot_id = null,
        updated_at = now()
    where academic_period_id = v_jan_period_id
      and (
        fixed_working_day_id is not null
        or coalesce(cardinality(fixed_working_day_ids), 0) > 0
        or coalesce(cardinality(fixed_time_slot_ids), 0) > 0
        or fixed_end_time_slot_id is not null
      );

    update public.scheduled_sessions
    set status = 'draft'::public.scheduled_session_status,
        is_locked = false,
        updated_at = now()
    where academic_period_id = v_jan_period_id
      and (is_locked = true or status = 'locked'::public.scheduled_session_status);

    update public.scheduled_sessions ss
    set participant_cohort_ids = coalesce(
          nullif(ta.participant_cohort_ids, '{}'::uuid[]),
          array[ss.cohort_id]
        ),
        combined_cohort_size = coalesce(ta.combined_cohort_size, ss.combined_cohort_size)
    from public.teaching_allocations ta
    where ss.teaching_allocation_id = ta.id
      and ss.academic_period_id = v_jan_period_id
      and coalesce(cardinality(ss.participant_cohort_ids), 0) = 0;
  end if;
end $$;

-- 5. Tighten get_attendance_protected_session_ids so pre-period empty open
--    shells never suppress draft generation.
create or replace function public.get_attendance_protected_session_ids(
  target_academic_period_id uuid
)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select distinct ss.id
  from public.scheduled_sessions ss
  join public.academic_periods ap on ap.id = ss.academic_period_id
  join public.class_sessions cs
    on cs.scheduled_session_id = ss.id
    or (
      cs.teaching_allocation_id = ss.teaching_allocation_id
      and cs.academic_period_id = ss.academic_period_id
    )
  where ss.academic_period_id = target_academic_period_id
    and ss.status in ('draft', 'confirmed', 'locked')
    and cs.status <> 'cancelled'
    and (
      cs.status = 'completed'
      or cs.session_date >= ap.starts_on
      or exists (
        select 1
        from public.class_attendance_entries cae
        where cae.class_session_id = cs.id
      )
    );
$$;

revoke all on function public.get_attendance_protected_session_ids(uuid) from public;
grant execute on function public.get_attendance_protected_session_ids(uuid) to authenticated;

-- 6. Upgrade save_generated_timetable_draft:
--    - Preserve attendance-protected sessions (never delete what the planner skipped)
--    - Populate participant_cohort_ids and combined_cohort_size on insert
create or replace function public.save_generated_timetable_draft(
  target_academic_period_id uuid,
  generated_sessions jsonb,
  generation_summary jsonb default '{}'::jsonb
)
returns table (
  generation_run_id uuid,
  saved_session_count integer,
  locked_session_count integer,
  unscheduled_session_count integer
)
language plpgsql security definer set search_path = '' as $$
declare
  session_item jsonb;
  run_id uuid;
  active_department uuid := public.current_user_primary_department_id();
  saved_total integer := 0;
  locked_total integer := 0;
  unscheduled_total integer :=
    coalesce((generation_summary ->> 'unscheduledSessionCount')::integer, 0);
  requested_total integer :=
    coalesce((generation_summary ->> 'requestedSessionCount')::integer, 0);
  conflict_total integer :=
    coalesce((generation_summary ->> 'conflictCount')::integer, 0);
  protected_ids uuid[];
  alloc_participants uuid[];
  alloc_combined_size integer;
begin
  if auth.uid() is null or active_department is null
    or not public.current_user_can_manage_department(active_department) then
    raise exception using errcode = '42501',
      message = 'Select an authorized working department before generating.';
  end if;
  if jsonb_typeof(generated_sessions) <> 'array' then
    raise exception using errcode = '22023',
      message = 'Generated sessions must be supplied as a JSON array.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'timetable-generation:' || active_department::text || ':'
      || target_academic_period_id::text, 0
  ));

  select coalesce(array_agg(protected_id), '{}'::uuid[])
  into protected_ids
  from public.get_attendance_protected_session_ids(target_academic_period_id) as protected_id;

  -- Detach any class_sessions from unlocked non-protected sessions being removed
  update public.class_sessions cs
  set scheduled_session_id = null,
      updated_at = now()
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where cs.scheduled_session_id = session.id
    and session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and (session.is_locked = false and session.status in ('draft', 'confirmed', 'cancelled'))
    and not (session.id = any(protected_ids));

  -- Delete any orphaned/suspended sessions for this department (unless protected)
  delete from public.scheduled_sessions session
  using public.teaching_allocations allocation, public.cohorts cohort, public.programmes programme
  where session.teaching_allocation_id = allocation.id
    and session.cohort_id = cohort.id
    and cohort.programme_id = programme.id
    and session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and (allocation.status in ('suspended', 'archived') or not allocation.is_timetable_enabled or session.status = 'cancelled')
    and not (session.id = any(protected_ids));

  select count(*) into locked_total
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and (session.is_locked or session.status = 'locked' or session.id = any(protected_ids));

  delete from public.scheduled_sessions session
  using public.cohorts cohort, public.programmes programme
  where session.cohort_id = cohort.id
    and cohort.programme_id = programme.id
    and session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and session.is_locked = false
    and session.status in ('draft', 'confirmed', 'cancelled')
    and not (session.id = any(protected_ids));

  for session_item in select value from jsonb_array_elements(generated_sessions)
  loop
    if coalesce((session_item ->> 'isLocked')::boolean, false) then
      continue;
    end if;

    select
      coalesce(nullif(allocation.participant_cohort_ids, '{}'::uuid[]), array[allocation.cohort_id]),
      allocation.combined_cohort_size
    into alloc_participants, alloc_combined_size
    from public.teaching_allocations allocation
    join public.cohorts cohort on cohort.id = allocation.cohort_id
    join public.programmes programme on programme.id = cohort.programme_id
    where allocation.id = (session_item ->> 'teachingAllocationId')::uuid
      and allocation.academic_period_id = target_academic_period_id
      and programme.department_id = active_department;

    if not found then
      raise exception using errcode = '42501',
        message = 'A generated session belongs to another department.';
    end if;

    insert into public.scheduled_sessions (
      academic_period_id, teaching_allocation_id, cohort_id, unit_id,
      trainer_id, working_day_id, start_time_slot_id, end_time_slot_id,
      room_id, session_number, delivery_mode, status, source,
      conflict_state, is_locked, participant_cohort_ids, combined_cohort_size,
      notes, created_by, updated_by
    ) values (
      target_academic_period_id,
      (session_item ->> 'teachingAllocationId')::uuid,
      (session_item ->> 'cohortId')::uuid,
      (session_item ->> 'unitId')::uuid,
      (session_item ->> 'trainerId')::uuid,
      (session_item ->> 'workingDayId')::uuid,
      (session_item ->> 'startTimeSlotId')::uuid,
      (session_item ->> 'endTimeSlotId')::uuid,
      (session_item ->> 'roomId')::uuid,
      (session_item ->> 'sessionNumber')::smallint,
      (session_item ->> 'deliveryMode')::public.teaching_delivery_mode,
      'draft'::public.scheduled_session_status,
      'generator'::public.scheduled_session_source,
      'clear'::public.scheduled_session_conflict_state,
      false,
      alloc_participants,
      alloc_combined_size,
      'Generated by the institutional timetabler.',
      auth.uid(),
      auth.uid()
    );
    saved_total := saved_total + 1;
  end loop;

  perform public.reconcile_attendance_to_scheduled_sessions(target_academic_period_id);

  insert into public.timetable_generation_runs (
    academic_period_id, department_id, requested_session_count,
    scheduled_session_count, unscheduled_session_count, conflict_count,
    summary, created_by
  ) values (
    target_academic_period_id, active_department, requested_total,
    saved_total, unscheduled_total, conflict_total,
    generation_summary, auth.uid()
  ) returning id into run_id;

  return query select run_id, saved_total, locked_total, unscheduled_total;
end;
$$;

revoke all on function public.save_generated_timetable_draft(uuid, jsonb, jsonb) from public;
grant execute on function public.save_generated_timetable_draft(uuid, jsonb, jsonb) to authenticated;

-- 7. Filter completed/past-completion cohorts out of scheduler bookings
--    and institution trainer timetable report rows.
create or replace function public.get_scheduler_resource_bookings(
  target_academic_period_id uuid
)
returns table (
  id uuid,
  academic_period_id uuid,
  teaching_allocation_id uuid,
  cohort_id uuid,
  unit_id uuid,
  trainer_id uuid,
  working_day_id uuid,
  start_time_slot_id uuid,
  end_time_slot_id uuid,
  room_id uuid,
  session_number smallint,
  delivery_mode public.teaching_delivery_mode,
  status public.scheduled_session_status,
  source public.scheduled_session_source,
  conflict_state public.scheduled_session_conflict_state,
  is_locked boolean,
  is_external boolean,
  participant_cohort_ids uuid[],
  combined_cohort_size integer,
  notes text,
  created_at timestamptz,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    session.id,
    session.academic_period_id,
    session.teaching_allocation_id,
    session.cohort_id,
    session.unit_id,
    session.trainer_id,
    session.working_day_id,
    session.start_time_slot_id,
    session.end_time_slot_id,
    session.room_id,
    session.session_number,
    session.delivery_mode,
    session.status,
    session.source,
    session.conflict_state,
    (
      session.is_locked
      or programme.department_id
        <> public.current_user_primary_department_id()
    ) as is_locked,
    programme.department_id
      <> public.current_user_primary_department_id() as is_external,
    session.participant_cohort_ids,
    session.combined_cohort_size,
    session.notes,
    session.created_at,
    session.updated_at
  from public.scheduled_sessions session
  join public.academic_periods period on period.id = session.academic_period_id
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where session.academic_period_id = target_academic_period_id
    and session.status in ('draft', 'confirmed', 'locked')
    and cohort.status in ('planned', 'active')
    and cohort.is_timetable_available = true
    and (cohort.expected_completion_date is null or cohort.expected_completion_date >= period.starts_on)
    and public.current_user_has_role(
      array['hod', 'system_admin']::public.app_role[]
    );
$$;

revoke all on function public.get_scheduler_resource_bookings(uuid) from public;
grant execute on function public.get_scheduler_resource_bookings(uuid) to authenticated;

create or replace function public.get_institution_trainer_timetable_rows(
  target_academic_period_id uuid
)
returns table (
  session_id uuid,
  working_day_label text,
  day_sequence integer,
  starts_at time,
  ends_at time,
  cohort_id uuid,
  cohort_code text,
  cohort_name text,
  cohort_size integer,
  participant_cohorts jsonb,
  unit_code text,
  unit_name text,
  trainer_id uuid,
  trainer_name text,
  trainer_staff_number text,
  trainer_target_hours numeric,
  room_code text,
  room_name text,
  session_status text,
  is_locked boolean,
  department_code text,
  department_name text
)
language sql stable security definer set search_path = '' as $$
  select
    session.id,
    initcap(day.day_of_week::text),
    day.sequence_number,
    start_slot.starts_at,
    end_slot.ends_at,
    cohort.id,
    cohort.code,
    cohort.name,
    coalesce(session.combined_cohort_size, cohort.actual_size, 0),
    coalesce((
      select jsonb_agg(
        jsonb_build_object('id', participant.id, 'code', participant.code, 'name', participant.name)
        order by participant.code
      )
      from public.cohorts participant
      where participant.id = any(array_append(coalesce(session.participant_cohort_ids, '{}'::uuid[]), session.cohort_id))
        and participant.status in ('planned', 'active')
        and (participant.expected_completion_date is null or participant.expected_completion_date >= period.starts_on)
    ), '[]'::jsonb),
    unit_record.code,
    unit_record.name,
    trainer.id,
    trainer.full_name,
    trainer.staff_number,
    trainer.normal_weekly_hours,
    room.code,
    coalesce(room.name, 'No room assigned'),
    session.status::text,
    session.is_locked,
    department.code,
    department.name
  from public.scheduled_sessions session
  join public.academic_periods period on period.id = session.academic_period_id
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  join public.departments department on department.id = programme.department_id
  join public.units unit_record on unit_record.id = session.unit_id
  join public.trainers trainer on trainer.id = session.trainer_id
  join public.working_days day on day.id = session.working_day_id
  join public.time_slots start_slot on start_slot.id = session.start_time_slot_id
  join public.time_slots end_slot on end_slot.id = session.end_time_slot_id
  left join public.rooms room on room.id = session.room_id
  where session.academic_period_id = target_academic_period_id
    and session.status in ('draft', 'confirmed', 'locked')
    and cohort.status in ('planned', 'active')
    and cohort.is_timetable_available = true
    and (cohort.expected_completion_date is null or cohort.expected_completion_date >= period.starts_on)
    and public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
  union all
  select
    entry.id,
    entry.day_label,
    entry.day_sequence,
    entry.starts_at,
    entry.ends_at,
    entry.id,
    entry.cohort_label,
    entry.cohort_label,
    0,
    jsonb_build_array(jsonb_build_object('id', entry.id, 'code', entry.cohort_label, 'name', entry.cohort_label)),
    entry.unit_code,
    entry.unit_name,
    trainer.id,
    trainer.full_name,
    trainer.staff_number,
    trainer.normal_weekly_hours,
    entry.room_code,
    entry.room_name,
    'manual',
    false,
    entry.source_department_code,
    entry.source_department_name
  from public.manual_trainer_timetable_entries entry
  join public.trainers trainer on trainer.id = entry.trainer_id
  where entry.academic_period_id = target_academic_period_id
    and public.current_user_has_role(array['hod', 'system_admin']::public.app_role[])
  order by 14, 3, 4;
$$;

revoke all on function public.get_institution_trainer_timetable_rows(uuid) from public;
grant execute on function public.get_institution_trainer_timetable_rows(uuid) to authenticated;


