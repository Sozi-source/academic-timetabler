-- ============================================================
-- Migration: Atomic full-day (08:00–16:00) schedule selection
-- across both Teaching Allocations and Timetable Editor.
--
-- Fixes:
-- 1. Allows validate_scheduled_session_conflicts() to count
--    full-day clinical supervision blocks at 120m (2.0h)
--    weekly load credit instead of 480m (8.0h), matching
--    get_institution_trainer_workloads().
-- 2. Updates set_unit_offering_full_day_schedule() so it also
--    works cleanly when a unit is already allocated (keeping
--    selected_slots_only trainer_availability and
--    teaching_allocations aligned).
-- 3. Adds set_scheduled_session_full_day_safely() and updates
--    schedule_allocation_session_safely() + move helper so
--    Timetable Editor (Move/Edit, Quick Edit, Place Unit)
--    can convert or place any session as Full Day (08:00–16:00)
--    atomically without sibling self-clashes or duration mismatch.
-- ============================================================

begin;

-- 1. Update validate_scheduled_session_conflicts() so full-day clinical
--    allocations count as 120m (2.0h) toward weekly trainer load.
create or replace function public.validate_scheduled_session_conflicts()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  selected_start_slot public.time_slots%rowtype;
  selected_end_slot public.time_slots%rowtype;
  selected_trainer public.trainers%rowtype;
  approved_full_day boolean := false;
  selected_participant_cohort_ids uuid[] := '{}'::uuid[];
  session_duration_minutes integer;
  session_weekly_load_minutes integer;
  existing_daily_minutes integer;
  existing_weekly_minutes integer;
  clashing_record record;
begin
  if new.status in ('cancelled', 'archived') then
    new.conflict_state := 'clear';
    return new;
  end if;

  select * into selected_start_slot from public.time_slots where id = new.start_time_slot_id;
  select * into selected_end_slot from public.time_slots where id = new.end_time_slot_id;
  select * into selected_trainer from public.trainers where id = new.trainer_id;

  select coalesce(allocation.is_full_day_session, false)
  into approved_full_day
  from public.teaching_allocations allocation
  where allocation.id = new.teaching_allocation_id;

  -- Explicit per-session participants win; otherwise resolve authoritative membership.
  if new.participant_cohort_ids is not null and cardinality(new.participant_cohort_ids) > 0 then
    selected_participant_cohort_ids := array(
      select distinct c_id
      from unnest(array_append(new.participant_cohort_ids, new.cohort_id)) as c_id
      where c_id is not null
    );
  else
    select public.resolve_participant_cohort_ids(
      allocation.cohort_id,
      allocation.teaching_offering_id
    )
    into selected_participant_cohort_ids
    from public.teaching_allocations allocation
    where allocation.id = new.teaching_allocation_id;

    if selected_participant_cohort_ids is null
      or cardinality(selected_participant_cohort_ids) = 0 then
      selected_participant_cohort_ids := array[new.cohort_id];
    end if;
  end if;

  session_duration_minutes :=
    extract(epoch from (selected_end_slot.ends_at - selected_start_slot.starts_at))::integer / 60;

  session_weekly_load_minutes := case
    when approved_full_day or new.delivery_mode = 'clinical' or session_duration_minutes >= 480 then 120
    else session_duration_minutes
  end;

  -- Trainer clash
  if new.trainer_id is not null then
    select
      existing.id,
      t.full_name as trainer_name,
      u.code as unit_code,
      c.code as cohort_code
    into clashing_record
    from public.scheduled_sessions existing
    join public.trainers t on t.id = existing.trainer_id
    join public.units u on u.id = existing.unit_id
    join public.cohorts c on c.id = existing.cohort_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.id <> new.id
      and existing.academic_period_id = new.academic_period_id
      and existing.working_day_id = new.working_day_id
      and existing.trainer_id = new.trainer_id
      and existing.status not in ('cancelled', 'archived')
      and existing_start.starts_at < selected_end_slot.ends_at
      and selected_start_slot.starts_at < existing_end.ends_at
    limit 1;

    if clashing_record.id is not null then
      raise exception using
        errcode = '23P01',
        message = format('Trainer clash: Trainer %s already has session %s (%s) during the selected time.', clashing_record.trainer_name, clashing_record.unit_code, clashing_record.cohort_code);
    end if;
  end if;

  -- Cohort clash, naming the cohort that actually overlaps
  select
    existing.id,
    clashing.code as clash_cohort_code,
    owner.code as owner_cohort_code,
    u.code as unit_code,
    u.name as unit_name
  into clashing_record
  from public.scheduled_sessions existing
  join public.cohorts owner on owner.id = existing.cohort_id
  join public.units u on u.id = existing.unit_id
  join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
  join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
  join lateral (
    select c.id, c.code
    from public.cohorts c
    where c.id = any(
      array_append(coalesce(existing.participant_cohort_ids, '{}'::uuid[]), existing.cohort_id)
    )
      and c.id = any(selected_participant_cohort_ids)
    order by (c.id = new.cohort_id) desc, c.code
    limit 1
  ) clashing on true
  where existing.id <> new.id
    and existing.academic_period_id = new.academic_period_id
    and existing.working_day_id = new.working_day_id
    and existing.status not in ('cancelled', 'archived')
    and existing_start.starts_at < selected_end_slot.ends_at
    and selected_start_slot.starts_at < existing_end.ends_at
  limit 1;

  if clashing_record.id is not null then
    raise exception using
      errcode = '23P01',
      message = format(
        'Cohort clash: Participating cohort %s already has %s (%s) during the selected time.%s',
        clashing_record.clash_cohort_code,
        clashing_record.unit_code,
        clashing_record.unit_name,
        case
          when clashing_record.owner_cohort_code is distinct from clashing_record.clash_cohort_code
            then format(' That session is a shared class led by %s.', clashing_record.owner_cohort_code)
          else ''
        end
      );
  end if;

  -- Room clash
  if new.room_id is not null then
    select
      existing.id,
      r.name as room_name,
      u.code as unit_code,
      c.code as cohort_code
    into clashing_record
    from public.scheduled_sessions existing
    join public.rooms r on r.id = existing.room_id
    join public.units u on u.id = existing.unit_id
    join public.cohorts c on c.id = existing.cohort_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.id <> new.id
      and existing.academic_period_id = new.academic_period_id
      and existing.working_day_id = new.working_day_id
      and existing.room_id = new.room_id
      and existing.status not in ('cancelled', 'archived')
      and existing_start.starts_at < selected_end_slot.ends_at
      and selected_start_slot.starts_at < existing_end.ends_at
    limit 1;

    if clashing_record.id is not null then
      raise exception using
        errcode = '23P01',
        message = format('Room clash: Room %s is already booked for %s (%s) during the selected time.', clashing_record.room_name, clashing_record.unit_code, clashing_record.cohort_code);
    end if;
  end if;

  select coalesce(
    sum(extract(epoch from (existing_end.ends_at - existing_start.starts_at))::integer / 60),
    0
  )
  into existing_daily_minutes
  from public.scheduled_sessions existing
  join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
  join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
  where existing.id <> new.id
    and existing.academic_period_id = new.academic_period_id
    and existing.working_day_id = new.working_day_id
    and existing.trainer_id = new.trainer_id
    and existing.status not in ('cancelled', 'archived');

  if not approved_full_day
    and selected_trainer.id is not null
    and existing_daily_minutes + session_duration_minutes
      > selected_trainer.maximum_daily_hours * 60 then
    raise exception using
      errcode = 'P0001',
      message = 'The scheduled session would exceed the trainer maximum daily workload';
  end if;

  select coalesce(
    sum(
      case
        when coalesce(existing_allocation.is_full_day_session, false)
          or existing.delivery_mode = 'clinical'
          or extract(epoch from (existing_end.ends_at - existing_start.starts_at))::integer / 60 >= 480
        then 120
        else extract(epoch from (existing_end.ends_at - existing_start.starts_at))::integer / 60
      end
    ),
    0
  )
  into existing_weekly_minutes
  from public.scheduled_sessions existing
  left join public.teaching_allocations existing_allocation
    on existing_allocation.id = existing.teaching_allocation_id
  join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
  join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
  where existing.id <> new.id
    and existing.academic_period_id = new.academic_period_id
    and existing.trainer_id = new.trainer_id
    and existing.status not in ('cancelled', 'archived');

  if selected_trainer.id is not null
    and existing_weekly_minutes + session_weekly_load_minutes
      > selected_trainer.maximum_weekly_hours * 60 then
    raise exception using
      errcode = 'P0001',
      message = 'The scheduled session would exceed the trainer maximum weekly workload';
  end if;

  new.conflict_state := 'clear';
  return new;
end;
$$;

-- 2. Allow set_unit_offering_full_day_schedule() to configure full day
--    on BOTH unallocated and already-allocated offerings atomically,
--    aligning selected_slots_only trainer_availability before updating allocations.
create or replace function public.set_unit_offering_full_day_schedule(
  p_offering_id uuid,
  p_working_day_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_department uuid := public.current_user_primary_department_id();
  offering public.unit_offerings%rowtype;
  first_slot_id uuid;
  last_slot_id uuid;
  first_start time;
  last_end time;
  full_day_minutes integer;
  teaching_slot_count integer;
  target_offering_ids uuid[];
begin
  if auth.uid() is null
    or active_department is null
    or not public.current_user_can_manage_department(active_department) then
    raise exception using
      errcode = '42501',
      message = 'Select an authorized working department first';
  end if;

  select unit_offering.*
  into offering
  from public.unit_offerings unit_offering
  join public.cohorts cohort on cohort.id = unit_offering.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where unit_offering.id = p_offering_id
    and programme.department_id = active_department
  for update of unit_offering;

  if offering.id is null then
    raise exception 'The unit on offer was not found in the working department';
  end if;

  if not exists (
    select 1
    from public.working_days working_day
    where working_day.id = p_working_day_id
      and working_day.academic_period_id = offering.academic_period_id
      and working_day.is_enabled = true
  ) then
    raise exception 'Select an enabled working day for this Academic Period';
  end if;

  select
    (array_agg(slot.id order by slot.sequence_number, slot.starts_at, slot.id))[1],
    (array_agg(slot.id order by slot.sequence_number desc, slot.ends_at desc, slot.id desc))[1],
    min(slot.starts_at),
    max(slot.ends_at),
    extract(epoch from (max(slot.ends_at) - min(slot.starts_at)))::integer / 60,
    count(*)
  into
    first_slot_id,
    last_slot_id,
    first_start,
    last_end,
    full_day_minutes,
    teaching_slot_count
  from public.time_slots slot
  where slot.academic_period_id = offering.academic_period_id
    and slot.is_enabled = true
    and slot.slot_type = 'teaching';

  if teaching_slot_count = 0
    or first_start <> time '08:00'
    or last_end <> time '16:00'
    or full_day_minutes <> 480 then
    raise exception
      'Configure enabled teaching sessions covering 08:00 to 16:00 before saving a full-day rotation';
  end if;

  if offering.confirmed_shared_offering_id is null then
    target_offering_ids := array[offering.id];
  else
    select array_agg(member.id order by member.id)
    into target_offering_ids
    from public.unit_offerings member
    where member.confirmed_shared_offering_id = offering.confirmed_shared_offering_id;
  end if;

  if coalesce(cardinality(target_offering_ids), 0) = 0 then
    target_offering_ids := array[offering.id];
  end if;

  delete from public.unit_offering_fixed_slots fixed_setting
  where fixed_setting.unit_offering_id = any(target_offering_ids);

  insert into public.unit_offering_fixed_slots (
    unit_offering_id,
    working_day_id,
    time_slot_id,
    sequence_number,
    created_by
  )
  select
    target_offering.id,
    p_working_day_id,
    slot.id,
    row_number() over (
      partition by target_offering.id
      order by slot.sequence_number, slot.starts_at, slot.id
    )::smallint,
    auth.uid()
  from unnest(target_offering_ids) target_offering(id)
  cross join public.time_slots slot
  where slot.academic_period_id = offering.academic_period_id
    and slot.is_enabled = true
    and slot.slot_type = 'teaching';

  update public.unit_offerings member
  set
    fixed_schedule_required = true,
    fixed_working_day_id = p_working_day_id,
    fixed_time_slot_id = first_slot_id,
    is_full_day_session = true,
    full_day_end_time_slot_id = last_slot_id,
    weekly_sessions = 1,
    session_duration_minutes = 480,
    updated_at = now(),
    updated_by = auth.uid()
  where member.id = any(target_offering_ids);

  if offering.confirmed_shared_offering_id is not null then
    update public.teaching_offerings shared_offering
    set
      weekly_sessions = 1,
      session_duration_minutes = 480,
      updated_at = now(),
      updated_by = auth.uid()
    where shared_offering.id = offering.confirmed_shared_offering_id;
  end if;

  -- Ensure selected_slots_only trainers assigned to any synchronized
  -- allocation have availability on every full-day slot BEFORE updating
  -- teaching_allocations (which invokes set_allocation_fixed_session_context).
  insert into public.trainer_availability (
    trainer_id,
    academic_period_id,
    working_day_id,
    time_slot_id
  )
  select distinct
    allocation.trainer_id,
    offering.academic_period_id,
    p_working_day_id,
    slot.id
  from public.teaching_allocations allocation
  join public.trainers trainer on trainer.id = allocation.trainer_id
  cross join public.time_slots slot
  where allocation.academic_period_id = offering.academic_period_id
    and allocation.status in ('draft', 'active', 'suspended')
    and trainer.availability_mode = 'selected_slots_only'
    and slot.academic_period_id = offering.academic_period_id
    and slot.is_enabled = true
    and slot.slot_type = 'teaching'
    and (
      (
        offering.confirmed_shared_offering_id is not null
        and allocation.teaching_offering_id = offering.confirmed_shared_offering_id
      )
      or (
        offering.confirmed_shared_offering_id is null
        and allocation.teaching_offering_id is null
        and allocation.cohort_id = offering.cohort_id
        and allocation.unit_id = offering.unit_id
      )
    )
  on conflict (trainer_id, academic_period_id, working_day_id, time_slot_id)
  do nothing;

  update public.teaching_allocations allocation
  set
    fixed_working_day_id = p_working_day_id,
    fixed_working_day_ids = array[p_working_day_id],
    fixed_time_slot_ids = array[first_slot_id],
    is_full_day_session = true,
    fixed_end_time_slot_id = last_slot_id,
    weekly_sessions = 1,
    session_duration_minutes = 480,
    delivery_mode = 'clinical'::public.teaching_delivery_mode,
    updated_at = now(),
    updated_by = auth.uid()
  where allocation.academic_period_id = offering.academic_period_id
    and allocation.status in ('draft', 'active', 'suspended')
    and (
      (
        offering.confirmed_shared_offering_id is not null
        and allocation.teaching_offering_id = offering.confirmed_shared_offering_id
      )
      or (
        offering.confirmed_shared_offering_id is null
        and allocation.teaching_offering_id is null
        and allocation.cohort_id = offering.cohort_id
        and allocation.unit_id = offering.unit_id
      )
    );
end;
$$;

revoke all
on function public.set_unit_offering_full_day_schedule(uuid, uuid)
from public;

grant execute
on function public.set_unit_offering_full_day_schedule(uuid, uuid)
to authenticated;

-- 3. Atomic RPC for Timetable Editor (Move/Edit & Quick Edit):
--    Converts an existing scheduled_session (and consolidates any sibling
--    sessions of the same allocation) into one full-day (08:00–16:00) block.
create or replace function public.set_scheduled_session_full_day_safely(
  target_session_id uuid,
  target_working_day_id uuid,
  target_room_id uuid default null,
  target_notes text default null,
  target_trainer_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_session public.scheduled_sessions%rowtype;
  selected_allocation public.teaching_allocations%rowtype;
  selected_room public.rooms%rowtype;
  selected_trainer public.trainers%rowtype;
  first_slot_id uuid;
  last_slot_id uuid;
  start_time time;
  end_time time;
  full_day_minutes integer;
  teaching_slot_count integer;
  trainer_is_changing boolean;
  effective_trainer_id uuid;
  room_is_changing boolean;
  effective_participant_cohort_ids uuid[] := '{}'::uuid[];
  effective_cohort_size integer := 0;
  source_offering_ids uuid[] := '{}'::uuid[];
  clash_record record;
  previous_values jsonb;
begin
  if not public.current_user_has_role(array['hod','system_admin']::public.app_role[]) then
    raise exception using errcode = '42501', message = 'You are not authorized to edit the timetable.';
  end if;

  select * into selected_session
  from public.scheduled_sessions
  where id = target_session_id
  for update;

  if selected_session.id is null then
    raise exception using errcode = 'P0002', message = 'The scheduled session was not found.';
  end if;

  if selected_session.is_locked or selected_session.status = 'locked' then
    raise exception using errcode = '23514', message = 'Unlock this session before changing it to full day.';
  end if;

  select * into selected_allocation
  from public.teaching_allocations
  where id = selected_session.teaching_allocation_id
  for update;

  if selected_allocation.id is null then
    raise exception using errcode = 'P0002', message = 'The teaching allocation for this session was not found.';
  end if;

  if not exists (
    select 1 from public.working_days
    where id = target_working_day_id
      and academic_period_id = selected_session.academic_period_id
      and is_enabled = true
  ) then
    raise exception using errcode = '23514', message = 'The selected working day is not available.';
  end if;

  select
    (array_agg(slot.id order by slot.sequence_number, slot.starts_at, slot.id))[1],
    (array_agg(slot.id order by slot.sequence_number desc, slot.ends_at desc, slot.id desc))[1],
    min(slot.starts_at),
    max(slot.ends_at),
    extract(epoch from (max(slot.ends_at) - min(slot.starts_at)))::integer / 60,
    count(*)
  into
    first_slot_id,
    last_slot_id,
    start_time,
    end_time,
    full_day_minutes,
    teaching_slot_count
  from public.time_slots slot
  where slot.academic_period_id = selected_session.academic_period_id
    and slot.is_enabled = true
    and slot.slot_type = 'teaching';

  if teaching_slot_count = 0
    or first_slot_id is null
    or last_slot_id is null
    or start_time is null
    or end_time is null
    or start_time >= end_time then
    raise exception using errcode = '23514', message = 'No contiguous teaching time range is configured for full-day scheduling.';
  end if;

  trainer_is_changing := target_trainer_id is not null
    and target_trainer_id is distinct from selected_session.trainer_id;
  effective_trainer_id := coalesce(target_trainer_id, selected_session.trainer_id);

  room_is_changing := target_room_id is not null
    and target_room_id is distinct from selected_allocation.preferred_room_id;

  if selected_session.participant_cohort_ids is not null
    and cardinality(selected_session.participant_cohort_ids) > 0 then
    effective_participant_cohort_ids := array(
      select distinct c_id
      from unnest(array_append(selected_session.participant_cohort_ids, selected_session.cohort_id)) as c_id
      where c_id is not null
    );
  else
    effective_participant_cohort_ids := public.resolve_participant_cohort_ids(
      selected_allocation.cohort_id,
      selected_allocation.teaching_offering_id
    );
  end if;

  if cardinality(effective_participant_cohort_ids) = 0 then
    effective_participant_cohort_ids := array[selected_session.cohort_id];
  end if;

  effective_cohort_size := coalesce(
    nullif(public.resolve_participant_cohort_size(effective_participant_cohort_ids), 0),
    selected_session.combined_cohort_size,
    0
  );

  if target_room_id is not null then
    select * into selected_room from public.rooms where id = target_room_id;
    if selected_room.id is null or not selected_room.is_active or not selected_room.is_timetable_available then
      raise exception using errcode = '23514', message = 'The selected room is unavailable.';
    end if;
    if selected_room.capacity > 0 and effective_cohort_size > 0 and selected_room.capacity < effective_cohort_size then
      raise exception using errcode = '23514', message = format('Room capacity (%s) is below cohort size (%s).', selected_room.capacity, effective_cohort_size);
    end if;
  end if;

  if trainer_is_changing then
    select * into selected_trainer from public.trainers where id = target_trainer_id;
    if selected_trainer.id is null or not selected_trainer.is_active or not selected_trainer.is_timetable_available then
      raise exception using errcode = '23514', message = 'The selected trainer is unavailable.';
    end if;
  end if;

  -- Check clashes excluding sibling sessions of the same allocation
  -- (they will be consolidated into this single full-day session).
  if effective_trainer_id is not null then
    select existing.id, t.full_name into clash_record
    from public.scheduled_sessions existing
    join public.trainers t on t.id = existing.trainer_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.id <> selected_session.id
      and existing.teaching_allocation_id <> selected_session.teaching_allocation_id
      and existing.academic_period_id = selected_session.academic_period_id
      and existing.working_day_id = target_working_day_id
      and existing.status not in ('cancelled','archived')
      and existing_start.starts_at < end_time
      and existing_end.ends_at > start_time
      and existing.trainer_id = effective_trainer_id
    limit 1;

    if clash_record.id is not null then
      raise exception using errcode = '23P01', message = 'Trainer ' || clash_record.full_name || ' is already scheduled for another class during this full day.';
    end if;
  end if;

  select existing.id, clashing.code into clash_record
  from public.scheduled_sessions existing
  join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
  join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
  join lateral (
    select c.id, c.code
    from public.cohorts c
    where c.id = any(array_append(coalesce(existing.participant_cohort_ids, '{}'::uuid[]), existing.cohort_id))
      and c.id = any(effective_participant_cohort_ids)
    order by (c.id = selected_session.cohort_id) desc, c.code
    limit 1
  ) clashing on true
  where existing.id <> selected_session.id
    and existing.teaching_allocation_id <> selected_session.teaching_allocation_id
    and existing.academic_period_id = selected_session.academic_period_id
    and existing.working_day_id = target_working_day_id
    and existing.status not in ('cancelled','archived')
    and existing_start.starts_at < end_time
    and existing_end.ends_at > start_time
  limit 1;

  if clash_record.id is not null then
    raise exception using errcode = '23P01', message = 'Cohort ' || clash_record.code || ' is already scheduled for another class during this full day.';
  end if;

  if target_room_id is not null then
    select existing.id, r.name into clash_record
    from public.scheduled_sessions existing
    join public.rooms r on r.id = existing.room_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.id <> selected_session.id
      and existing.teaching_allocation_id <> selected_session.teaching_allocation_id
      and existing.academic_period_id = selected_session.academic_period_id
      and existing.working_day_id = target_working_day_id
      and existing.status not in ('cancelled','archived')
      and existing_start.starts_at < end_time
      and existing_end.ends_at > start_time
      and existing.room_id = target_room_id
    limit 1;

    if clash_record.id is not null then
      raise exception using errcode = '23P01', message = 'Room ' || clash_record.name || ' is already occupied during this full day.';
    end if;
  end if;

  previous_values := jsonb_build_object(
    'working_day_id', selected_session.working_day_id,
    'start_time_slot_id', selected_session.start_time_slot_id,
    'end_time_slot_id', selected_session.end_time_slot_id,
    'room_id', selected_session.room_id,
    'trainer_id', selected_session.trainer_id,
    'notes', selected_session.notes,
    'status', selected_session.status,
    'source', selected_session.source,
    'conflict_state', selected_session.conflict_state,
    'is_locked', selected_session.is_locked
  );

  -- Resolve member unit_offerings to update cleanly.
  if selected_allocation.teaching_offering_id is not null then
    select coalesce(array_agg(uo.id order by uo.id), '{}'::uuid[])
    into source_offering_ids
    from public.unit_offerings uo
    where uo.confirmed_shared_offering_id = selected_allocation.teaching_offering_id;
  end if;

  if coalesce(cardinality(source_offering_ids), 0) = 0
    and selected_allocation.source_unit_offering_id is not null then
    source_offering_ids := array[selected_allocation.source_unit_offering_id];
  end if;

  if coalesce(cardinality(source_offering_ids), 0) = 0 then
    select coalesce(array_agg(uo.id order by uo.id), '{}'::uuid[])
    into source_offering_ids
    from public.unit_offerings uo
    where uo.academic_period_id = selected_allocation.academic_period_id
      and uo.cohort_id = selected_allocation.cohort_id
      and uo.unit_id = selected_allocation.unit_id;
  end if;

  if coalesce(cardinality(source_offering_ids), 0) > 0 then
    delete from public.unit_offering_fixed_slots
    where unit_offering_id = any(source_offering_ids);

    insert into public.unit_offering_fixed_slots (
      unit_offering_id,
      working_day_id,
      time_slot_id,
      sequence_number,
      created_by
    )
    select
      uo_id,
      target_working_day_id,
      slot.id,
      row_number() over (
        partition by uo_id
        order by slot.sequence_number, slot.starts_at, slot.id
      )::smallint,
      auth.uid()
    from unnest(source_offering_ids) uo_id
    cross join public.time_slots slot
    where slot.academic_period_id = selected_session.academic_period_id
      and slot.is_enabled = true
      and slot.slot_type = 'teaching';

    update public.unit_offerings
    set
      fixed_schedule_required = true,
      fixed_working_day_id = target_working_day_id,
      fixed_time_slot_id = first_slot_id,
      is_full_day_session = true,
      full_day_end_time_slot_id = last_slot_id,
      weekly_sessions = 1,
      session_duration_minutes = full_day_minutes,
      updated_at = now(),
      updated_by = auth.uid()
    where id = any(source_offering_ids);
  end if;

  if selected_allocation.teaching_offering_id is not null then
    update public.teaching_offerings
    set
      weekly_sessions = 1,
      session_duration_minutes = full_day_minutes,
      updated_at = now(),
      updated_by = auth.uid()
    where id = selected_allocation.teaching_offering_id;
  end if;

  -- Ensure selected_slots_only trainer has availability across all slots
  -- on target_working_day_id BEFORE updating teaching_allocations.
  if effective_trainer_id is not null then
    insert into public.trainer_availability (
      trainer_id,
      academic_period_id,
      working_day_id,
      time_slot_id
    )
    select
      effective_trainer_id,
      selected_session.academic_period_id,
      target_working_day_id,
      slot.id
    from public.trainers trainer
    cross join public.time_slots slot
    where trainer.id = effective_trainer_id
      and trainer.availability_mode = 'selected_slots_only'
      and slot.academic_period_id = selected_session.academic_period_id
      and slot.is_enabled = true
      and slot.slot_type = 'teaching'
    on conflict (trainer_id, academic_period_id, working_day_id, time_slot_id)
    do nothing;
  end if;

  update public.teaching_allocations
  set
    trainer_id = case when trainer_is_changing then target_trainer_id else trainer_id end,
    preferred_room_id = case when room_is_changing then target_room_id else preferred_room_id end,
    fixed_working_day_id = target_working_day_id,
    fixed_working_day_ids = array[target_working_day_id],
    fixed_time_slot_ids = array[first_slot_id],
    is_full_day_session = true,
    fixed_end_time_slot_id = last_slot_id,
    weekly_sessions = 1,
    session_duration_minutes = full_day_minutes,
    delivery_mode = 'clinical'::public.teaching_delivery_mode,
    updated_by = auth.uid(),
    updated_at = now()
  where id = selected_allocation.id;

  -- Cancel redundant sibling sessions of this allocation now that it is 1x480m.
  update public.scheduled_sessions
  set
    status = 'cancelled'::public.scheduled_session_status,
    is_locked = false,
    updated_by = auth.uid(),
    updated_at = now()
  where teaching_allocation_id = selected_session.teaching_allocation_id
    and id <> selected_session.id
    and status not in ('cancelled', 'archived');

  update public.scheduled_sessions
  set
    working_day_id = target_working_day_id,
    start_time_slot_id = first_slot_id,
    end_time_slot_id = last_slot_id,
    session_number = 1,
    delivery_mode = 'clinical'::public.teaching_delivery_mode,
    room_id = target_room_id,
    trainer_id = effective_trainer_id,
    notes = nullif(trim(target_notes), ''),
    source = 'reschedule'::public.scheduled_session_source,
    conflict_state = 'clear'::public.scheduled_session_conflict_state,
    updated_by = auth.uid(),
    updated_at = now()
  where id = selected_session.id;

  insert into public.timetable_session_change_log (
    academic_period_id, scheduled_session_id, change_type, previous_values, new_values
  ) values (
    selected_session.academic_period_id,
    selected_session.id,
    'move',
    previous_values,
    jsonb_build_object(
      'working_day_id', target_working_day_id,
      'start_time_slot_id', first_slot_id,
      'end_time_slot_id', last_slot_id,
      'room_id', target_room_id,
      'trainer_id', effective_trainer_id,
      'notes', nullif(trim(target_notes), '')
    )
  );
end;
$$;

revoke all on function public.set_scheduled_session_full_day_safely(uuid, uuid, uuid, text, uuid) from public;
grant execute on function public.set_scheduled_session_full_day_safely(uuid, uuid, uuid, text, uuid) to authenticated;

comment on function public.set_scheduled_session_full_day_safely(uuid, uuid, uuid, text, uuid) is
  'Atomically converts/moves a scheduled session (and any sibling sessions of its allocation) into a single full-day 08:00–16:00 block.';

-- 4. Update schedule_allocation_session_safely() so placing a unit
--    with a multi-slot full-day range promotes the offering & allocation
--    to full-day cleanly before inserting the scheduled_sessions row.
create or replace function public.schedule_allocation_session_safely(
  target_allocation_id uuid,
  target_working_day_id uuid,
  target_start_time_slot_id uuid,
  target_end_time_slot_id uuid,
  target_room_id uuid default null,
  target_notes text default null,
  target_trainer_id uuid default null,
  target_is_locked boolean default true,
  target_participant_cohort_ids uuid[] default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_department uuid := public.current_user_primary_department_id();
  selected_allocation record;
  selected_room public.rooms%rowtype;
  selected_trainer public.trainers%rowtype;
  start_time time;
  end_time time;
  requested_duration integer;
  effective_trainer_id uuid;
  active_session_count integer;
  next_session_num smallint;
  clash_record record;
  new_session_id uuid;
  effective_participant_cohort_ids uuid[] := '{}'::uuid[];
  effective_cohort_size integer;
  source_offering_ids uuid[] := '{}'::uuid[];
begin
  if not public.current_user_has_role(array['hod','system_admin']::public.app_role[]) then
    raise exception using errcode = '42501', message = 'You are not authorized to schedule timetable sessions.';
  end if;

  select
    allocation.*,
    cohort.actual_size as cohort_actual_size,
    cohort.code as cohort_code
  into selected_allocation
  from public.teaching_allocations allocation
  join public.cohorts cohort on cohort.id = allocation.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where allocation.id = target_allocation_id
    and (active_department is null or programme.department_id = active_department)
  for update of allocation;

  if selected_allocation.id is null then
    raise exception using errcode = 'P0002', message = 'Teaching allocation not found in your department.';
  end if;

  if not selected_allocation.is_timetable_enabled then
    raise exception using errcode = '23514', message = 'This teaching allocation is not enabled for timetabling.';
  end if;

  select count(*) into active_session_count
  from public.scheduled_sessions
  where teaching_allocation_id = selected_allocation.id
    and status not in ('cancelled', 'archived');

  if not exists (
    select 1 from public.working_days
    where id = target_working_day_id
      and academic_period_id = selected_allocation.academic_period_id
      and is_enabled = true
  ) then
    raise exception using errcode = '23514', message = 'The selected working day is not available.';
  end if;

  select starts_at into start_time from public.time_slots
  where id = target_start_time_slot_id
    and academic_period_id = selected_allocation.academic_period_id
    and is_enabled = true and slot_type = 'teaching';

  select ends_at into end_time from public.time_slots
  where id = target_end_time_slot_id
    and academic_period_id = selected_allocation.academic_period_id
    and is_enabled = true and slot_type = 'teaching';

  if start_time is null or end_time is null or start_time >= end_time then
    raise exception using errcode = '23514', message = 'Select a valid teaching-time range.';
  end if;

  requested_duration := extract(epoch from (end_time - start_time))::integer / 60;

  if active_session_count >= selected_allocation.weekly_sessions
     and not (target_start_time_slot_id <> target_end_time_slot_id and requested_duration >= 480) then
    raise exception using errcode = '23514', message = format('All required sessions (%s) for this unit are already scheduled.', selected_allocation.weekly_sessions);
  end if;

  effective_trainer_id := coalesce(target_trainer_id, selected_allocation.trainer_id);

  if effective_trainer_id is not null then
    select * into selected_trainer from public.trainers where id = effective_trainer_id;
    if selected_trainer.id is null or not selected_trainer.is_active or not selected_trainer.is_timetable_available then
      raise exception using errcode = '23514', message = 'The selected trainer is unavailable.';
    end if;

    select
      existing.id,
      t.full_name as trainer_name,
      u.code as unit_code,
      c.code as cohort_code,
      r.name as room_name
    into clash_record
    from public.scheduled_sessions existing
    join public.trainers t on t.id = existing.trainer_id
    join public.units u on u.id = existing.unit_id
    join public.cohorts c on c.id = existing.cohort_id
    left join public.rooms r on r.id = existing.room_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.academic_period_id = selected_allocation.academic_period_id
      and existing.working_day_id = target_working_day_id
      and existing.status not in ('cancelled','archived')
      and existing_start.starts_at < end_time
      and existing_end.ends_at > start_time
      and existing.trainer_id = effective_trainer_id
    limit 1;

    if clash_record.id is not null then
      raise exception using errcode = '23P01',
        message = format('Trainer clash: %s is already scheduled to teach %s (%s)%s at this time.',
          clash_record.trainer_name, clash_record.unit_code, clash_record.cohort_code,
          case when clash_record.room_name is not null then ' in ' || clash_record.room_name else '' end
        );
    end if;
  end if;

  if target_participant_cohort_ids is not null and cardinality(target_participant_cohort_ids) > 0 then
    effective_participant_cohort_ids := array(
      select distinct c_id
      from unnest(array_append(target_participant_cohort_ids, selected_allocation.cohort_id)) as c_id
      where c_id is not null
    );
  else
    effective_participant_cohort_ids := public.resolve_participant_cohort_ids(
      selected_allocation.cohort_id,
      selected_allocation.teaching_offering_id
    );
  end if;

  if cardinality(effective_participant_cohort_ids) = 0 then
    effective_participant_cohort_ids := array[selected_allocation.cohort_id];
  end if;

  effective_cohort_size := public.resolve_participant_cohort_size(effective_participant_cohort_ids);
  if effective_cohort_size <= 0 then
    effective_cohort_size := coalesce(selected_allocation.cohort_actual_size, 0);
  end if;

  select
    existing.id,
    owner.code as owner_cohort_code,
    clashing.id as clash_cohort_id,
    clashing.code as clash_cohort_code,
    u.code as unit_code,
    u.name as unit_name,
    t.full_name as trainer_name,
    r.name as room_name
  into clash_record
  from public.scheduled_sessions existing
  join public.cohorts owner on owner.id = existing.cohort_id
  join public.units u on u.id = existing.unit_id
  left join public.trainers t on t.id = existing.trainer_id
  left join public.rooms r on r.id = existing.room_id
  join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
  join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
  join lateral (
    select c.id, c.code
    from public.cohorts c
    where c.id = any(
      array_append(coalesce(existing.participant_cohort_ids, '{}'::uuid[]), existing.cohort_id)
    )
      and c.id = any(effective_participant_cohort_ids)
    order by (c.id = selected_allocation.cohort_id) desc, c.code
    limit 1
  ) clashing on true
  where existing.academic_period_id = selected_allocation.academic_period_id
    and existing.working_day_id = target_working_day_id
    and existing.status not in ('cancelled','archived')
    and existing_start.starts_at < end_time
    and existing_end.ends_at > start_time
  limit 1;

  if clash_record.id is not null then
    if clash_record.clash_cohort_id = selected_allocation.cohort_id then
      raise exception using
        errcode = '23P01',
        message = format(
          'Cohort clash: Cohort "%s" already has %s (%s) with %s%s during this time.%s',
          clash_record.clash_cohort_code,
          clash_record.unit_code,
          clash_record.unit_name,
          coalesce(clash_record.trainer_name, 'Unassigned trainer'),
          case when clash_record.room_name is not null then ' in ' || clash_record.room_name else '' end,
          case
            when clash_record.owner_cohort_code is distinct from clash_record.clash_cohort_code
              then format(' That session is a shared class led by %s.', clash_record.owner_cohort_code)
            else ''
          end
        );
    else
      raise exception using
        errcode = '23P01',
        message = format(
          'Cohort clash: Shared partner cohort "%s" (participating in this unit) already has %s (%s) with %s%s during this time. All participating cohorts must be free simultaneously.',
          clash_record.clash_cohort_code,
          clash_record.unit_code,
          clash_record.unit_name,
          coalesce(clash_record.trainer_name, 'Unassigned trainer'),
          case when clash_record.room_name is not null then ' in ' || clash_record.room_name else '' end
        );
    end if;
  end if;

  if target_room_id is not null then
    select * into selected_room from public.rooms where id = target_room_id;
    if selected_room.id is null or not selected_room.is_active or not selected_room.is_timetable_available then
      raise exception using errcode = '23514', message = 'The selected room is unavailable.';
    end if;

    if selected_room.capacity < effective_cohort_size and selected_room.capacity > 0 and effective_cohort_size > 0 then
      raise exception using errcode = '23514', message = format('Room capacity (%s) is below cohort size (%s).', selected_room.capacity, effective_cohort_size);
    end if;

    select
      existing.id,
      r.name as room_name,
      u.code as unit_code,
      c.code as cohort_code
    into clash_record
    from public.scheduled_sessions existing
    join public.rooms r on r.id = existing.room_id
    join public.units u on u.id = existing.unit_id
    join public.cohorts c on c.id = existing.cohort_id
    join public.time_slots existing_start on existing_start.id = existing.start_time_slot_id
    join public.time_slots existing_end on existing_end.id = existing.end_time_slot_id
    where existing.academic_period_id = selected_allocation.academic_period_id
      and existing.working_day_id = target_working_day_id
      and existing.status not in ('cancelled','archived')
      and existing_start.starts_at < end_time
      and existing_end.ends_at > start_time
      and existing.room_id = target_room_id
    limit 1;

    if clash_record.id is not null then
      raise exception using errcode = '23P01',
        message = format('Room clash: Room %s is already booked for %s (%s) at this time.',
          clash_record.room_name, clash_record.unit_code, clash_record.cohort_code);
    end if;
  end if;

  -- If the HOD placed a full-day block, sync unit_offerings and teaching_allocations
  -- beforehand so validate_scheduled_session_relationships() and conflict triggers match.
  if target_start_time_slot_id <> target_end_time_slot_id and requested_duration >= 480 then
    if selected_allocation.teaching_offering_id is not null then
      select coalesce(array_agg(uo.id order by uo.id), '{}'::uuid[])
      into source_offering_ids
      from public.unit_offerings uo
      where uo.confirmed_shared_offering_id = selected_allocation.teaching_offering_id;
    end if;

    if coalesce(cardinality(source_offering_ids), 0) = 0
      and selected_allocation.source_unit_offering_id is not null then
      source_offering_ids := array[selected_allocation.source_unit_offering_id];
    end if;

    if coalesce(cardinality(source_offering_ids), 0) > 0 then
      delete from public.unit_offering_fixed_slots
      where unit_offering_id = any(source_offering_ids);

      insert into public.unit_offering_fixed_slots (
        unit_offering_id,
        working_day_id,
        time_slot_id,
        sequence_number,
        created_by
      )
      select
        uo_id,
        target_working_day_id,
        slot.id,
        row_number() over (
          partition by uo_id
          order by slot.sequence_number, slot.starts_at, slot.id
        )::smallint,
        auth.uid()
      from unnest(source_offering_ids) uo_id
      cross join public.time_slots slot
      where slot.academic_period_id = selected_allocation.academic_period_id
        and slot.is_enabled = true
        and slot.slot_type = 'teaching';

      update public.unit_offerings
      set
        fixed_schedule_required = true,
        fixed_working_day_id = target_working_day_id,
        fixed_time_slot_id = target_start_time_slot_id,
        is_full_day_session = true,
        full_day_end_time_slot_id = target_end_time_slot_id,
        weekly_sessions = 1,
        session_duration_minutes = requested_duration,
        updated_at = now(),
        updated_by = auth.uid()
      where id = any(source_offering_ids);
    end if;

    if selected_allocation.teaching_offering_id is not null then
      update public.teaching_offerings
      set
        weekly_sessions = 1,
        session_duration_minutes = requested_duration,
        updated_at = now(),
        updated_by = auth.uid()
      where id = selected_allocation.teaching_offering_id;
    end if;

    if effective_trainer_id is not null then
      insert into public.trainer_availability (
        trainer_id,
        academic_period_id,
        working_day_id,
        time_slot_id
      )
      select
        effective_trainer_id,
        selected_allocation.academic_period_id,
        target_working_day_id,
        slot.id
      from public.trainers trainer
      cross join public.time_slots slot
      where trainer.id = effective_trainer_id
        and trainer.availability_mode = 'selected_slots_only'
        and slot.academic_period_id = selected_allocation.academic_period_id
        and slot.is_enabled = true
        and slot.slot_type = 'teaching'
      on conflict (trainer_id, academic_period_id, working_day_id, time_slot_id)
      do nothing;
    end if;

    update public.teaching_allocations
    set
      trainer_id = coalesce(target_trainer_id, trainer_id),
      preferred_room_id = coalesce(target_room_id, preferred_room_id),
      fixed_working_day_id = target_working_day_id,
      fixed_working_day_ids = array[target_working_day_id],
      fixed_time_slot_ids = array[target_start_time_slot_id],
      is_full_day_session = true,
      fixed_end_time_slot_id = target_end_time_slot_id,
      weekly_sessions = 1,
      session_duration_minutes = requested_duration,
      delivery_mode = 'clinical'::public.teaching_delivery_mode,
      updated_by = auth.uid(),
      updated_at = now()
    where id = selected_allocation.id;

    -- Reload allocation row state for insert values below
    selected_allocation.weekly_sessions := 1;
    selected_allocation.session_duration_minutes := requested_duration;
    selected_allocation.delivery_mode := 'clinical'::public.teaching_delivery_mode;

    update public.scheduled_sessions
    set
      status = 'cancelled'::public.scheduled_session_status,
      is_locked = false,
      updated_by = auth.uid(),
      updated_at = now()
    where teaching_allocation_id = selected_allocation.id
      and status not in ('cancelled', 'archived');
  end if;

  select coalesce(max(session_number), 0) + 1 into next_session_num
  from public.scheduled_sessions
  where teaching_allocation_id = selected_allocation.id
    and status not in ('cancelled','archived');

  if target_trainer_id is not null and target_trainer_id is distinct from selected_allocation.trainer_id then
    update public.teaching_allocations
    set trainer_id = target_trainer_id, updated_by = auth.uid(), updated_at = now()
    where id = selected_allocation.id;
  end if;

  if target_room_id is not null and target_room_id is distinct from selected_allocation.preferred_room_id then
    update public.teaching_allocations
    set preferred_room_id = target_room_id, updated_by = auth.uid(), updated_at = now()
    where id = selected_allocation.id;
  end if;

  insert into public.scheduled_sessions (
    academic_period_id,
    teaching_allocation_id,
    cohort_id,
    unit_id,
    trainer_id,
    working_day_id,
    start_time_slot_id,
    end_time_slot_id,
    room_id,
    session_number,
    delivery_mode,
    status,
    source,
    conflict_state,
    is_locked,
    notes,
    participant_cohort_ids,
    combined_cohort_size,
    created_by,
    updated_by
  ) values (
    selected_allocation.academic_period_id,
    selected_allocation.id,
    selected_allocation.cohort_id,
    selected_allocation.unit_id,
    effective_trainer_id,
    target_working_day_id,
    target_start_time_slot_id,
    target_end_time_slot_id,
    target_room_id,
    next_session_num,
    selected_allocation.delivery_mode,
    case when target_is_locked then 'locked'::public.scheduled_session_status else 'draft'::public.scheduled_session_status end,
    'manual'::public.scheduled_session_source,
    'clear'::public.scheduled_session_conflict_state,
    target_is_locked,
    nullif(trim(target_notes), ''),
    effective_participant_cohort_ids,
    effective_cohort_size,
    auth.uid(),
    auth.uid()
  ) returning id into new_session_id;

  insert into public.timetable_session_change_log (
    academic_period_id, scheduled_session_id, change_type, previous_values, new_values
  ) values (
    selected_allocation.academic_period_id,
    new_session_id,
    'move',
    '{}'::jsonb,
    jsonb_build_object(
      'working_day_id', target_working_day_id,
      'start_time_slot_id', target_start_time_slot_id,
      'end_time_slot_id', target_end_time_slot_id,
      'room_id', target_room_id,
      'trainer_id', effective_trainer_id,
      'notes', nullif(trim(target_notes), ''),
      'is_locked', target_is_locked,
      'session_number', next_session_num,
      'participant_cohort_ids', effective_participant_cohort_ids
    )
  );

  return new_session_id;
end;
$$;

revoke all on function public.schedule_allocation_session_safely(uuid, uuid, uuid, uuid, uuid, text, uuid, boolean, uuid[]) from public;
grant execute on function public.schedule_allocation_session_safely(uuid, uuid, uuid, uuid, uuid, text, uuid, boolean, uuid[]) to authenticated;

commit;
