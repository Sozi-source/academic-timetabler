-- ============================================================
-- Migration: Reuse SEP-DEC-26 day & time slots for external
--            (non-HND) trainers in JAN-APR-27, lock their
--            sessions, and unlock internal HND sessions.
-- ============================================================

do $$
declare
  v_jan_period_id uuid := '5e16a453-5977-435d-890e-57abbfc2e52e'::uuid;
  v_hnd_dept_id uuid := '5dad2236-def0-4270-96f8-2dfca48fed64'::uuid;
  v_s record;
  v_a record;
begin
  if not exists (select 1 from public.academic_periods where id = v_jan_period_id) then
    return;
  end if;

  -- 1. Unlock internal (HND) sessions in JAN-APR-27
  update public.scheduled_sessions ss
  set status = 'draft'::public.scheduled_session_status,
      is_locked = false
  from public.trainers t
  where ss.academic_period_id = v_jan_period_id
    and ss.trainer_id = t.id
    and t.department_id = v_hnd_dept_id
    and (ss.is_locked = true or ss.status = 'locked'::public.scheduled_session_status);

  -- 2. Move clashing internal draft sessions to open slots (cancelling Elias DHN 3102 briefly for swap)
  update public.scheduled_sessions set status = 'cancelled'::public.scheduled_session_status, is_locked = false where id = 'aebc48be-62cc-452c-8b9c-9be9a47b0303'::uuid;
  for v_s in
    select * from (values
      ('3462856a-f417-44d3-a55e-9b1a1ae94cf5'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '1f38f920-12db-467c-b403-00b79e6428aa'::uuid),
      ('c5f769a8-7c3f-4c93-a5f4-f855ea81a56d'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '1564dd2f-5a56-46fc-9385-24cc0cabbc25'::uuid),
      ('f6749adb-e33c-4923-93d0-57ee9e5671a0'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, 'dec78a95-02ef-41a5-9771-146e32325a29'::uuid),
      ('e480d9cc-1f59-4ee0-b345-8ff9f0382e2e'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, 'dec78a95-02ef-41a5-9771-146e32325a29'::uuid),
      ('ed68d3a1-c7bf-41af-8f60-93f744465e5d'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, 'dec78a95-02ef-41a5-9771-146e32325a29'::uuid),
      ('aebc48be-62cc-452c-8b9c-9be9a47b0303'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, 'dec78a95-02ef-41a5-9771-146e32325a29'::uuid)
    ) as m(session_id, working_day_id, slot_id, room_id)
  loop
    update public.scheduled_sessions
    set working_day_id = v_s.working_day_id,
        start_time_slot_id = v_s.slot_id,
        end_time_slot_id = v_s.slot_id,
        room_id = v_s.room_id,
        status = 'draft'::public.scheduled_session_status,
        is_locked = false
    where id = v_s.session_id;
  end loop;

  -- 3. Temporarily cancel external sessions so swap cycles apply cleanly
  update public.scheduled_sessions ss
  set status = 'cancelled'::public.scheduled_session_status,
      is_locked = false
  from public.trainers t
  where ss.academic_period_id = v_jan_period_id
    and ss.trainer_id = t.id
    and t.department_id <> v_hnd_dept_id
    and ss.status in ('draft', 'confirmed', 'locked');

  -- 4. Align and lock external trainer sessions to SEP-DEC-26 slots
  for v_s in
    select * from (values
      ('31f1d64b-04da-4505-80ae-4827ef263434'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '94759441-6ead-4f2b-af27-e2a1dbd2b879'::uuid),
      ('b18c92a7-a017-44ed-97d6-6873217d0520'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '1f38f920-12db-467c-b403-00b79e6428aa'::uuid),
      ('ab9060d2-b174-4c11-84fd-50ed9fb0b3f3'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '1a5f8f3e-e039-4aca-8d6e-5b208951b7d1'::uuid),
      ('f5af5dd8-78fe-45f3-9ab4-9cd372a31d56'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('d9fb2032-c3d9-4181-9b94-599e00b7dbc9'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '30433047-a56e-41ff-b527-a1c3ae1a8acd'::uuid),
      ('67938d1a-a68a-4775-b3ff-8c9ad955a8a6'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '30433047-a56e-41ff-b527-a1c3ae1a8acd'::uuid),
      ('f4f4fcc7-f4a7-4014-8c61-ec8f652f9ba3'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '956136ae-1b2d-42fa-885c-fc558f2e3fc0'::uuid),
      ('18612ceb-0fba-495b-9d31-e4383e52ef90'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '1564dd2f-5a56-46fc-9385-24cc0cabbc25'::uuid),
      ('02b3e740-7537-4c74-8d7b-abab4756cd20'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '7d3411bd-819f-4e96-8945-fabc1599639a'::uuid),
      ('56c500e8-f5d9-4cd9-ac03-6c6594fef75a'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '5adc74b5-73a2-453d-a2fe-a87bd9a6f566'::uuid),
      ('e0716084-7a7e-4e09-a3dc-be3bcdc55709'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '2155669e-cef1-4de5-bcab-f52516a869ff'::uuid),
      ('c4fd9572-63b6-4f3c-9057-6201a94f04b0'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '94759441-6ead-4f2b-af27-e2a1dbd2b879'::uuid),
      ('3cce8bd1-c343-4967-8075-0d7ea197844d'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('678a2556-7580-4f06-9957-3ca5d66d78f8'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '96fdf7ac-eb29-4612-bb4b-b65287b9dfac'::uuid),
      ('bac23ee5-6545-4a5f-b453-11c5d2ea36f6'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('fa541db2-f498-4f61-85a2-aa155ff78c92'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '1564dd2f-5a56-46fc-9385-24cc0cabbc25'::uuid),
      ('9c880062-9936-4ae8-8d0a-10d58a2776b8'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('96eae570-e470-4827-b468-129fa3a96b48'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('5962c974-3689-48b8-8cf1-cddfe2d14188'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('aa4d5dbb-c668-4564-bfdd-e93510c92704'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('3fdc447c-aa74-4a7b-b84b-f89e8db47479'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '1564dd2f-5a56-46fc-9385-24cc0cabbc25'::uuid),
      ('2c4fc38e-8306-4fc8-abd9-8f601f92d611'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '59be9bd8-27cb-421e-ba37-bf0f01df65e9'::uuid),
      ('cf911a71-d8a8-4857-8bc8-c7e4f89f669d'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '02a12c7a-63c0-45bb-9d32-b24bdd749e01'::uuid),
      ('b9a49c32-677e-410e-ac89-81d387f19819'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '94759441-6ead-4f2b-af27-e2a1dbd2b879'::uuid),
      ('4811f540-182c-445a-8b12-f0f27413f383'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '94759441-6ead-4f2b-af27-e2a1dbd2b879'::uuid)
    ) as m(session_id, working_day_id, slot_id, room_id)
  loop
    update public.scheduled_sessions
    set working_day_id = v_s.working_day_id,
        start_time_slot_id = v_s.slot_id,
        end_time_slot_id = v_s.slot_id,
        room_id = v_s.room_id,
        status = 'locked'::public.scheduled_session_status,
        is_locked = true
    where id = v_s.session_id;
  end loop;

  -- 5. Persist fixed_working_day_ids and fixed_time_slot_ids on external allocations
  for v_a in
    select * from (values
      ('8e2ed682-e423-4eff-a7b9-85120aeb2d56'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, array['2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('022e6d69-899e-43fc-93b4-98eacca2281f'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, array['8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('6a0e8dd2-baf4-4b35-b198-f5362c9ece8b'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('640f4993-cdeb-4f91-8760-a119c09e7421'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, array['63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('6921455d-7112-40a7-8fe8-1f516f2dc64a'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, array['c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('f9f0f30b-e5c6-42a0-a7b1-c851648ab7d6'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('8987f4e1-33be-4e1a-8dd3-ade2156d00ba'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, array['63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('297c555f-4a3c-4133-87fe-0363052aef40'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, array['2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid]),
      ('c7456d4c-53d3-400c-befc-27cc7328f9f0'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('02fc2f66-bade-4082-8147-4c3e14c2ba03'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, array['8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('4632d045-fd59-4f6e-95b9-5f6e718f4a2d'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid]),
      ('6832682f-5e47-42c2-a229-deb74810354e'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid]),
      ('dc3cdbfe-e90b-454f-b095-efd0950522b4'::uuid, '2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid, array['2eeda09c-a3c8-4a96-b325-00b9b4bb674e'::uuid], array['869e5920-1379-4277-bcb4-67ef6c157522'::uuid]),
      ('dbb999ac-8b35-4eb4-9fed-2f7b2c0fc7e8'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, array['8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid, 'c00d4bbf-119e-4dff-a6a4-d19f6603b7b4'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, 'd59f71c0-f9d8-495a-9250-308c8b41f731'::uuid]),
      ('764bb20e-e98a-423d-9bda-23432983e764'::uuid, '63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, array['63d9140e-3679-4e95-b38c-36d3c65d8587'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid, '0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('87d22c65-569e-472f-abcc-629e41914063'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid]),
      ('6bb311ee-770b-46b0-ac06-4ee796e07176'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid], array['0e085442-ef3e-404d-9292-de9dbe97e467'::uuid]),
      ('45c475d2-3423-4211-80cd-a29e8ae5735a'::uuid, '38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, array['38996094-ce7c-4c6a-8a98-3915f27bea5f'::uuid, '8d9b0235-9d59-4dae-a37f-9b5bade904f8'::uuid], array['d59f71c0-f9d8-495a-9250-308c8b41f731'::uuid, '869e5920-1379-4277-bcb4-67ef6c157522'::uuid])
    ) as m(allocation_id, fixed_day_id, fixed_day_ids, fixed_slot_ids)
  loop
    update public.teaching_allocations
    set fixed_working_day_id = v_a.fixed_day_id,
        fixed_working_day_ids = v_a.fixed_day_ids,
        fixed_time_slot_ids = v_a.fixed_slot_ids
    where id = v_a.allocation_id;
  end loop;
end $$;
