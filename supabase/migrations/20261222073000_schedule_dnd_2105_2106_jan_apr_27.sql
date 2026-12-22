-- Place reactivated shared classes DND 2105 (Diet therapy II) and DND 2106
-- (Principles of Food Processing and Preservation) on JAN-APR-27 while keeping
-- both shared across DND JAN/MAR 26 + DNDT JAN 27 (combined_cohort_size = 11).
--
-- Moves one movable draft session: CND 2101 (Management of Malnutrition, Milkah,
-- CND JAN/MAR 26 + DND JAN/MAR 26) from Thu AS (Kitchen Garden) -> Mon MMS (LH 2)
-- to free Thu AS for DND 2106. Leaves CND 2103 (locked full-day Wed), DNDT 1105,
-- DHN 2307, and Elijah's restricted Tue/Wed AS Biostatistics slots untouched.

begin;

do $$
declare
  v_period_id uuid;
  v_owner_cohort_id uuid;
  v_participant_ids uuid[];
  v_cnd_2101_session_id uuid := 'b14b556f-99db-4a5b-ad5c-132e758563ee'::uuid;
  v_dnd_2105_alloc_id uuid := '8c150fb1-54d8-42fa-b0cb-621e84d3da73'::uuid;
  v_dnd_2106_alloc_id uuid := '61b91406-9f97-43c4-9875-1f7ba1656c0b'::uuid;
  v_dnd_2105_unit_id uuid;
  v_dnd_2106_unit_id uuid;
  v_milkah_id uuid := '61ae2fd2-752c-40fd-86b7-871e33689fbb'::uuid;
  v_martin_id uuid := 'e64cabf1-2cc6-4f51-9621-cb20c861db12'::uuid;
  v_lh2_room_id uuid := '3efc1c15-83a2-4e97-b1b3-37e3d10e695b'::uuid;      -- LH 2 (cap 60)
  v_pt2_room_id uuid := 'aa9439cc-c295-4bc8-9a0b-c23cec809d74'::uuid;      -- PT 2 (cap 60)
  v_food_lab_room_id uuid := '956136ae-1b2d-42fa-885c-fc558f2e3fc0'::uuid; -- Food Lab (cap 60)
  v_mon_id uuid := '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid;
  v_thu_id uuid := '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid;
  v_fri_id uuid := '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid;
  v_ms_id uuid := 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid;  -- 08:00-10:00
  v_mms_id uuid := '869e5920-1379-4277-bcb4-67ef6c157522'::uuid; -- 10:30-12:30
  v_as_id uuid := '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid;  -- 14:00-16:00
begin
  select academic_period_id, cohort_id, unit_id, participant_cohort_ids
  into v_period_id, v_owner_cohort_id, v_dnd_2105_unit_id, v_participant_ids
  from public.teaching_allocations
  where id = v_dnd_2105_alloc_id;

  select unit_id
  into v_dnd_2106_unit_id
  from public.teaching_allocations
  where id = v_dnd_2106_alloc_id;

  if v_period_id is null or v_dnd_2105_unit_id is null or v_dnd_2106_unit_id is null then
    raise exception 'Expected JAN-APR-27 allocations for DND 2105 / DND 2106 were not found';
  end if;

  -- 1. Move CND 2101 (draft, Milkah) from Thu AS -> Mon MMS (LH 2)
  update public.scheduled_sessions
  set
    working_day_id = v_mon_id,
    start_time_slot_id = v_mms_id,
    end_time_slot_id = v_mms_id,
    room_id = v_lh2_room_id,
    notes = left(concat_ws(
      E'\n',
      nullif(trim(notes), ''),
      'Moved from Thu 14:00-16:00 to Mon 10:30-12:30 (LH 2) to open Thu AS for shared DND 2106.'
    ), 1000),
    updated_at = now()
  where id = v_cnd_2101_session_id
    and is_locked = false
    and status = 'draft';

  -- 2. DND 2105 — Diet therapy II (Session 1: Mon 14:00-16:00, PT 2)
  insert into public.scheduled_sessions (
    academic_period_id, teaching_allocation_id, cohort_id, unit_id, trainer_id,
    working_day_id, start_time_slot_id, end_time_slot_id, room_id,
    session_number, delivery_mode, status, source, conflict_state, is_locked,
    participant_cohort_ids, combined_cohort_size, notes
  )
  select
    v_period_id, v_dnd_2105_alloc_id, v_owner_cohort_id, v_dnd_2105_unit_id, v_milkah_id,
    v_mon_id, v_as_id, v_as_id, v_pt2_room_id,
    1, 'theory', 'draft', 'manual', 'clear', true,
    v_participant_ids, 11, 'Placed manually for reactivated shared class (DND JAN/MAR 26 + DNDT JAN 27).'
  where not exists (
    select 1 from public.scheduled_sessions
    where teaching_allocation_id = v_dnd_2105_alloc_id
      and session_number = 1
      and status in ('draft', 'confirmed', 'locked')
  );

  -- 3. DND 2105 — Diet therapy II (Session 2: Thu 08:00-10:00, PT 2)
  insert into public.scheduled_sessions (
    academic_period_id, teaching_allocation_id, cohort_id, unit_id, trainer_id,
    working_day_id, start_time_slot_id, end_time_slot_id, room_id,
    session_number, delivery_mode, status, source, conflict_state, is_locked,
    participant_cohort_ids, combined_cohort_size, notes
  )
  select
    v_period_id, v_dnd_2105_alloc_id, v_owner_cohort_id, v_dnd_2105_unit_id, v_milkah_id,
    v_thu_id, v_ms_id, v_ms_id, v_pt2_room_id,
    2, 'theory', 'draft', 'manual', 'clear', true,
    v_participant_ids, 11, 'Placed manually for reactivated shared class (DND JAN/MAR 26 + DNDT JAN 27).'
  where not exists (
    select 1 from public.scheduled_sessions
    where teaching_allocation_id = v_dnd_2105_alloc_id
      and session_number = 2
      and status in ('draft', 'confirmed', 'locked')
  );

  -- 4. DND 2106 — Principles of Food Processing and Preservation (Session 1: Thu 14:00-16:00, Food Lab)
  insert into public.scheduled_sessions (
    academic_period_id, teaching_allocation_id, cohort_id, unit_id, trainer_id,
    working_day_id, start_time_slot_id, end_time_slot_id, room_id,
    session_number, delivery_mode, status, source, conflict_state, is_locked,
    participant_cohort_ids, combined_cohort_size, notes
  )
  select
    v_period_id, v_dnd_2106_alloc_id, v_owner_cohort_id, v_dnd_2106_unit_id, v_martin_id,
    v_thu_id, v_as_id, v_as_id, v_food_lab_room_id,
    1, 'theory', 'draft', 'manual', 'clear', true,
    v_participant_ids, 11, 'Placed manually for reactivated shared class (DND JAN/MAR 26 + DNDT JAN 27).'
  where not exists (
    select 1 from public.scheduled_sessions
    where teaching_allocation_id = v_dnd_2106_alloc_id
      and session_number = 1
      and status in ('draft', 'confirmed', 'locked')
  );

  -- 5. DND 2106 — Principles of Food Processing and Preservation (Session 2: Fri 14:00-16:00, Food Lab)
  insert into public.scheduled_sessions (
    academic_period_id, teaching_allocation_id, cohort_id, unit_id, trainer_id,
    working_day_id, start_time_slot_id, end_time_slot_id, room_id,
    session_number, delivery_mode, status, source, conflict_state, is_locked,
    participant_cohort_ids, combined_cohort_size, notes
  )
  select
    v_period_id, v_dnd_2106_alloc_id, v_owner_cohort_id, v_dnd_2106_unit_id, v_martin_id,
    v_fri_id, v_as_id, v_as_id, v_food_lab_room_id,
    2, 'theory', 'draft', 'manual', 'clear', true,
    v_participant_ids, 11, 'Placed manually for reactivated shared class (DND JAN/MAR 26 + DNDT JAN 27).'
  where not exists (
    select 1 from public.scheduled_sessions
    where teaching_allocation_id = v_dnd_2106_alloc_id
      and session_number = 2
      and status in ('draft', 'confirmed', 'locked')
  );
end $$;

commit;
