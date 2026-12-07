-- ============================================================
-- Migration: Include trainer staff/PN numbers in institution
--            trainer timetable RPC and published version snapshots.
-- ============================================================

drop function if exists public.get_institution_trainer_timetable_rows(uuid);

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

comment on function public.get_institution_trainer_timetable_rows(uuid) is
  'Returns scheduled and manual trainer timetable rows including trainer staff/PN numbers.';

create or replace function public.create_timetable_version(
  target_academic_period_id uuid,
  version_title text,
  version_change_summary text default null
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  active_department uuid := public.current_user_primary_department_id();
  next_version integer;
  version_id uuid;
  sessions_total integer;
  blocked_total integer;
  version_snapshot jsonb;
begin
  if auth.uid() is null or active_department is null
    or not public.current_user_can_manage_department(active_department) then
    raise exception using errcode = '42501',
      message = 'Select an authorized working department before publishing.';
  end if;
  if nullif(trim(version_title), '') is null then
    raise exception using errcode = '22023',
      message = 'A timetable version title is required.';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(
    'timetable-version:' || active_department::text || ':'
      || target_academic_period_id::text, 0
  ));

  select count(*), count(*) filter (where session.conflict_state = 'blocked')
  into sessions_total, blocked_total
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and session.status in ('draft', 'confirmed', 'locked');

  if sessions_total = 0 then
    raise exception using errcode = 'P0001',
      message = 'No draft timetable sessions are available to version.';
  end if;
  if blocked_total > 0 then
    raise exception using errcode = 'P0001',
      message = 'Resolve all blocking timetable conflicts before creating a version.';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id', session.id,
    'cohortId', session.cohort_id,
    'cohortName', cohort.name,
    'unitId', session.unit_id,
    'unitCode', unit_record.code,
    'unitName', unit_record.name,
    'trainerId', session.trainer_id,
    'trainerName', coalesce(trainer.full_name, 'UNASSIGNED'),
    'trainerStaffNumber', trainer.staff_number,
    'roomId', session.room_id,
    'roomCode', room.code,
    'roomName', room.name,
    'workingDayId', session.working_day_id,
    'day', working_day.day_of_week,
    'daySequence', working_day.sequence_number,
    'startTimeSlotId', session.start_time_slot_id,
    'startTime', start_slot.starts_at,
    'endTimeSlotId', session.end_time_slot_id,
    'endTime', end_slot.ends_at,
    'sessionNumber', session.session_number,
    'deliveryMode', session.delivery_mode,
    'isLocked', session.is_locked,
    'notes', session.notes,
    'participantCohortIds', to_jsonb(session.participant_cohort_ids)
  ) order by working_day.sequence_number, start_slot.sequence_number,
    cohort.name, unit_record.code), '[]'::jsonb)
  into version_snapshot
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  join public.units unit_record on unit_record.id = session.unit_id
  left join public.trainers trainer on trainer.id = session.trainer_id
  left join public.rooms room on room.id = session.room_id
  join public.working_days working_day on working_day.id = session.working_day_id
  join public.time_slots start_slot on start_slot.id = session.start_time_slot_id
  join public.time_slots end_slot on end_slot.id = session.end_time_slot_id
  where session.academic_period_id = target_academic_period_id
    and programme.department_id = active_department
    and session.status in ('draft', 'confirmed', 'locked');

  select coalesce(max(version_number), 0) + 1 into next_version
  from public.timetable_versions
  where department_id = active_department
    and academic_period_id = target_academic_period_id;

  insert into public.timetable_versions (
    department_id, academic_period_id, version_number, status, title,
    change_summary, session_count, conflict_count, snapshot, created_by
  ) values (
    active_department, target_academic_period_id, next_version, 'draft',
    trim(version_title), nullif(trim(version_change_summary), ''),
    sessions_total, blocked_total, version_snapshot, auth.uid()
  ) returning id into version_id;

  insert into public.timetable_publication_events (
    timetable_version_id, event_type, from_status, to_status, note, performed_by
  ) values (
    version_id, 'created', null, 'draft',
    nullif(trim(version_change_summary), ''), auth.uid()
  );

  return version_id;
end;
$$;

revoke all on function public.create_timetable_version(uuid, text, text) from public;
grant execute on function public.create_timetable_version(uuid, text, text) to authenticated;

comment on function public.create_timetable_version(uuid, text, text) is
  'Creates a new timetable version with snapshot including participantCohortIds and trainerStaffNumber.';
