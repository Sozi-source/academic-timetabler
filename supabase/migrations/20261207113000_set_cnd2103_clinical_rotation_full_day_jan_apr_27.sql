-- ============================================================
-- Migration: Configure CND 2103 · Clinical Rotation (CND/DND JAN/MAR 26)
--            as a full-day block (08:00–16:00) on Monday in CLIN-S
--            for JAN-APR-27, and publish updated timetable version v4.
-- ============================================================

do $$
declare
  v_jan_period_id uuid := '5e16a453-5977-435d-890e-57abbfc2e52e'::uuid;
  v_hnd_dept_id uuid := '5dad2236-def0-4270-96f8-2dfca48fed64'::uuid;
  v_monday_id uuid := '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid;
  v_ms_id uuid := 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid;
  v_mms_id uuid := '869e5920-1379-4277-bcb4-67ef6c157522'::uuid;
  v_as_id uuid := '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid;
  v_clin_s_id uuid := '96fdf7ac-eb29-4612-bb4b-b65287b9dfac'::uuid;
  v_fl_id uuid := '956136ae-1b2d-42fa-885c-fc558f2e3fc0'::uuid;
  v_fl2_id uuid := 'dec78a95-02ef-41a5-9771-146e32325a29'::uuid;
  v_cnd_offering_id uuid := 'caa06b71-9b2e-4b62-abff-6208e01faccd'::uuid;
  v_dnd_offering_id uuid := 'eaa001be-09c0-448c-815b-05b7506c09d5'::uuid;
  v_shared_offering_id uuid := '53a577f7-91d8-4856-a1e1-48c1e68d1c69'::uuid;
  v_alloc_id uuid := '16a72005-8f16-4eaf-816c-59f8217d3338'::uuid;
  v_session_id uuid := '34d5b831-01d7-4178-85ee-1e252a27144e'::uuid;
  v_actor_id uuid := 'cc6f1046-54f1-477a-a2b3-76d827368db8'::uuid;
  v_prev_version_id uuid;
  v_next_version integer;
  v_new_version_id uuid;
  v_sessions_total integer;
  v_blocked_total integer;
  v_snapshot jsonb;
begin
  if not exists (select 1 from public.academic_periods where id = v_jan_period_id) then
    return;
  end if;

  -- 1. Move Monday Morning/Mid-Morning non-clinical sessions out of CLIN-S
  --    into free rooms (FL-2 and FL) so CLIN-S is open all day Monday.
  update public.scheduled_sessions
  set room_id = v_fl2_id,
      updated_at = now()
  where id = '73007942-c5b2-40ed-858e-3eda2b3ec9f0'::uuid
    and academic_period_id = v_jan_period_id;

  update public.scheduled_sessions
  set room_id = v_fl_id,
      updated_at = now()
  where id = 'f18999dc-e5fe-4acd-af4e-1a1c8f719055'::uuid
    and academic_period_id = v_jan_period_id;

  -- 2. Configure CND 2103 & DND 2103 unit offerings + shared offering as
  --    a full-day block (08:00–16:00) on Monday.
  delete from public.unit_offering_fixed_slots
  where unit_offering_id in (v_cnd_offering_id, v_dnd_offering_id);

  insert into public.unit_offering_fixed_slots (
    unit_offering_id, working_day_id, time_slot_id, sequence_number, created_by
  )
  select uo_id, v_monday_id, slot_id, seq_num, v_actor_id
  from unnest(array[v_cnd_offering_id, v_dnd_offering_id]) as uo_id
  cross join (values
    (v_ms_id, 1::smallint),
    (v_mms_id, 2::smallint),
    (v_as_id, 3::smallint)
  ) as slots(slot_id, seq_num);

  update public.unit_offerings
  set fixed_schedule_required = true,
      fixed_working_day_id = v_monday_id,
      fixed_time_slot_id = v_ms_id,
      is_full_day_session = true,
      full_day_end_time_slot_id = v_as_id,
      weekly_sessions = 1,
      session_duration_minutes = 480,
      updated_at = now(),
      updated_by = v_actor_id
  where id in (v_cnd_offering_id, v_dnd_offering_id);

  update public.teaching_offerings
  set weekly_sessions = 1,
      session_duration_minutes = 480,
      updated_at = now(),
      updated_by = v_actor_id
  where id = v_shared_offering_id;

  -- 3. Update active teaching allocation (trigger reads offering full-day fields)
  update public.teaching_allocations
  set fixed_working_day_id = v_monday_id,
      fixed_working_day_ids = array[v_monday_id],
      fixed_time_slot_ids = array[v_ms_id],
      is_full_day_session = true,
      fixed_end_time_slot_id = v_as_id,
      weekly_sessions = 1,
      session_duration_minutes = 480,
      delivery_mode = 'clinical'::public.teaching_delivery_mode,
      updated_at = now(),
      updated_by = v_actor_id
  where id = v_alloc_id;

  -- 4. Update live scheduled session to span 08:00–16:00 in CLIN-S
  update public.scheduled_sessions
  set working_day_id = v_monday_id,
      start_time_slot_id = v_ms_id,
      end_time_slot_id = v_as_id,
      room_id = v_clin_s_id,
      delivery_mode = 'clinical'::public.teaching_delivery_mode,
      updated_at = now(),
      updated_by = v_actor_id
  where id = v_session_id
    and academic_period_id = v_jan_period_id;

  -- 5. Archive previous published JAN-APR-27 version and publish updated snapshot
  select id into v_prev_version_id
  from public.timetable_versions
  where academic_period_id = v_jan_period_id
    and department_id = v_hnd_dept_id
    and status = 'published'
  order by version_number desc
  limit 1;

  if v_prev_version_id is not null then
    update public.timetable_versions
    set status = 'archived',
        archived_at = now()
    where id = v_prev_version_id;

    insert into public.timetable_publication_events (
      timetable_version_id, event_type, from_status, to_status, note, performed_by
    ) values (
      v_prev_version_id,
      'archived',
      'published',
      'archived',
      'Archived automatically when Clinical Rotation was updated to full-day (08:00–16:00).',
      v_actor_id
    );
  end if;

  select count(*), count(*) filter (where session.conflict_state = 'blocked')
  into v_sessions_total, v_blocked_total
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  where session.academic_period_id = v_jan_period_id
    and programme.department_id = v_hnd_dept_id
    and session.status in ('draft', 'confirmed', 'locked');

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
  into v_snapshot
  from public.scheduled_sessions session
  join public.cohorts cohort on cohort.id = session.cohort_id
  join public.programmes programme on programme.id = cohort.programme_id
  join public.units unit_record on unit_record.id = session.unit_id
  left join public.trainers trainer on trainer.id = session.trainer_id
  left join public.rooms room on room.id = session.room_id
  join public.working_days working_day on working_day.id = session.working_day_id
  join public.time_slots start_slot on start_slot.id = session.start_time_slot_id
  join public.time_slots end_slot on end_slot.id = session.end_time_slot_id
  where session.academic_period_id = v_jan_period_id
    and programme.department_id = v_hnd_dept_id
    and session.status in ('draft', 'confirmed', 'locked');

  select coalesce(max(version_number), 0) + 1
  into v_next_version
  from public.timetable_versions
  where department_id = v_hnd_dept_id
    and academic_period_id = v_jan_period_id;

  insert into public.timetable_versions (
    department_id, academic_period_id, version_number, status, title,
    change_summary, session_count, conflict_count, snapshot,
    created_by, published_by, published_at
  ) values (
    v_hnd_dept_id,
    v_jan_period_id,
    v_next_version,
    'published',
    'January-April 2027 · v' || v_next_version,
    'Configured CND 2103 · Clinical Rotation as full-day (08:00–16:00) on Monday in CLIN-S.',
    v_sessions_total,
    v_blocked_total,
    v_snapshot,
    v_actor_id,
    v_actor_id,
    now()
  ) returning id into v_new_version_id;

  insert into public.timetable_publication_events (
    timetable_version_id, event_type, from_status, to_status, note, performed_by
  ) values
    (v_new_version_id, 'created', null, 'draft', 'Configured CND 2103 · Clinical Rotation as full-day (08:00–16:00).', v_actor_id),
    (v_new_version_id, 'published', 'draft', 'published', 'Published automatically after full-day Clinical Rotation update.', v_actor_id);
end $$;
