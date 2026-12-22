-- Count full-day sessions (e.g. Clinical Rotations occupying the 3 standard
-- 2-hour teaching slots: 08:00-10:00, 10:30-12:30, 14:00-16:00) as 360 minutes
-- (6 teaching hours) instead of 480 minutes (8 wall-clock hours incl. breaks).

begin;

alter table public.teaching_allocations
  drop constraint if exists teaching_allocations_fixed_slots_check;

alter table public.teaching_allocations
  add constraint teaching_allocations_fixed_slots_check check (
    (
      fixed_working_day_id is null
      and cardinality(fixed_working_day_ids) = 0
      and cardinality(fixed_time_slot_ids) = 0
      and fixed_end_time_slot_id is null
      and is_full_day_session = false
    )
    or (
      fixed_working_day_id is not null
      and fixed_working_day_id = fixed_working_day_ids[1]
      and is_full_day_session = false
      and fixed_end_time_slot_id is null
      and cardinality(fixed_working_day_ids) = cardinality(fixed_time_slot_ids)
      and cardinality(fixed_time_slot_ids) >= 1
      and cardinality(fixed_time_slot_ids) <= weekly_sessions
    )
    or (
      fixed_working_day_id is not null
      and fixed_working_day_id = fixed_working_day_ids[1]
      and is_full_day_session = true
      and fixed_end_time_slot_id is not null
      and cardinality(fixed_working_day_ids) = 1
      and cardinality(fixed_time_slot_ids) = 1
      and weekly_sessions = 1
      and session_duration_minutes in (360, 480)
    )
  );

update public.unit_offerings
set
  session_duration_minutes = 360,
  updated_at = now()
where (is_full_day_session = true or session_duration_minutes = 480)
  and session_duration_minutes is distinct from 360;

update public.teaching_allocations
set
  session_duration_minutes = 360,
  updated_at = now()
where (is_full_day_session = true or session_duration_minutes = 480)
  and session_duration_minutes is distinct from 360;

update public.teaching_offerings
set
  session_duration_minutes = 360,
  updated_at = now()
where session_duration_minutes = 480;

commit;
